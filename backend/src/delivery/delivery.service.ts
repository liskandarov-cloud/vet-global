import { ForbiddenException, Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { DeliveryMethod, OrderDocKind, Prisma, ShipmentStatus, UserRole, PaymentStatus, PaymentTerm } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { SmsService } from '../sms/sms.service';
import { orderTotal } from '../common/pricing';
import { deliveryTotalForOrder } from './order-delivery';

const SHIP_RU: Record<ShipmentStatus, string> = {
  PENDING: 'ожидает отгрузки',
  ASSIGNED: 'назначен перевозчик',
  IN_TRANSIT: 'в пути',
  DELIVERED: 'доставлено',
  RETURNED: 'возврат',
};

export interface ShipmentDto {
  method?: DeliveryMethod;
  status?: ShipmentStatus;
  city?: string;
  address?: string;
  recipientName?: string;
  recipientPhone?: string;
  cost?: number;
  carrier?: string;
  trackingNumber?: string;
  estimatedDate?: string;
}

@Injectable()
export class DeliveryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sms: SmsService,
  ) {}

  async upsert(orderId: string, dto: ShipmentDto, user: AuthUser) {
    await this.assertOrderAccess(orderId, user, true);
    const sellerId = await this.resolveSeller(orderId, user);
    const data = {
      method: dto.method,
      status: dto.status,
      city: dto.city,
      address: dto.address,
      recipientName: dto.recipientName,
      recipientPhone: dto.recipientPhone,
      cost: dto.cost,
      carrier: dto.carrier,
      trackingNumber: dto.trackingNumber,
      estimatedDate: dto.estimatedDate ? new Date(dto.estimatedDate) : undefined,
    };
    // Одной транзакцией: если сумму менять уже нельзя, отправка не должна
    // остаться записанной с новой стоимостью — иначе счёт, который берёт
    // доставку из отправки, разошёлся бы с суммой заказа.
    const shipment = await this.prisma.$transaction(async (tx) => {
      const sh = await tx.shipment.upsert({
        where: { orderId_sellerId: { orderId, sellerId } },
        update: data,
        create: { orderId, sellerId, ...data },
      });
      await this.syncOrderTotal(tx, orderId, sellerId);
      return sh;
    });
    return this.serialize(shipment);
  }

  // Возвращает все отправки заказа: у заказа от нескольких поставщиков их
  // столько же, сколько продавцов, и показывать покупателю одну из них значит
  // скрыть остальные посылки.
  async get(orderId: string, user: AuthUser) {
    await this.assertOrderAccess(orderId, user, false);
    const shipments = await this.prisma.shipment.findMany({
      where: { orderId },
      orderBy: { createdAt: 'asc' },
    });
    return shipments.map((sh) => this.serialize(sh));
  }

  async setStatus(orderId: string, status: ShipmentStatus, user: AuthUser) {
    await this.assertOrderAccess(orderId, user, true);
    const sellerId = await this.resolveSeller(orderId, user);
    const existing = await this.prisma.shipment.findUnique({
      where: { orderId_sellerId: { orderId, sellerId } },
    });
    if (!existing) throw new NotFoundException('Shipment not found');
    const shipment = await this.prisma.shipment.update({
      where: { orderId_sellerId: { orderId, sellerId } },
      data: { status },
    });

    // Notify buyer of the logistics change by SMS (ТЗ 3.4).
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (order?.buyerPhone) {
      void this.sms
        .send(order.buyerPhone, `VetHub: доставка заказа #${orderId.slice(0, 8)} — ${SHIP_RU[status]}`)
        .catch(() => undefined);
    }
    return this.serialize(shipment);
  }

  // Сумма заказа включает доставку, поэтому при её назначении пересчитывается.
  //
  // Продавцам с тарифом доставку считают при оформлении — их отправка сумму уже
  // не меняет. Пересчёт остаётся для продавцов без тарифа: они назначают
  // стоимость здесь, и order.total —
  // это сумма к оплате: по ней создаётся платёж, её сверяет Payme, из неё
  // складываются счёт и документ ЭДО. Поэтому менять её задним числом можно
  // только пока заказ не оплачен и счёт не выставлен: иначе покупатель заплатил
  // одну сумму, а в документах оказалась другая.
  //
  // Прочие поля отправки (трек-номер, перевозчик) правятся свободно — проверка
  // срабатывает лишь когда меняется именно сумма.
  private async syncOrderTotal(tx: Prisma.TransactionClient, orderId: string, sellerId: string) {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      select: {
        subtotal: true,
        vetPointsUsed: true,
        total: true,
        deliveryCost: true,
        buyerId: true,
        paymentTerm: true,
        creditReleasedAt: true,
        invoices: { select: { id: true } },
        payments: { where: { status: PaymentStatus.PAID }, select: { id: true } },
        // Оплата перечислением — по части этого продавца: отмеченная им или
        // платёжка покупателя. Остальные части по-прежнему можно менять.
        transferPayments: { where: { sellerId }, select: { id: true } },
        documents: { where: { sellerId, kind: OrderDocKind.PAYMENT_ORDER }, select: { id: true } },
        // Расчёт, сделанный при оформлении: он определяет, чью отправку ещё
        // нужно прибавить, а чья стоимость уже включена в сумму.
        deliveryQuote: true,
        // Все отправки заказа: покупатель платит за доставку каждого поставщика.
        shipments: { select: { sellerId: true, cost: true } },
      },
    });
    if (!order) return;

    const deliveryCost = deliveryTotalForOrder(
      order.deliveryQuote,
      order.shipments.map((sh) => ({ sellerId: sh.sellerId, cost: Number(sh.cost) })),
    );
    const next = orderTotal(Number(order.subtotal), Number(order.vetPointsUsed), deliveryCost);
    if (next === Number(order.total)) {
      // Сумма не изменилась, но стоимость доставки могла: её держим в актуальном
      // виде отдельно, на неё смотрят счёт и отчёты.
      if (deliveryCost !== Number(order.deliveryCost)) {
        await tx.order.update({ where: { id: orderId }, data: { deliveryCost } });
      }
      return;
    }

    if (order.transferPayments.length || order.documents.length) {
      throw new BadRequestException(
        'Стоимость доставки нельзя изменить: покупатель уже оплатил вашу часть по счёту. Сумма к оплате осталась бы прежней, а документы разошлись бы с платежом.',
      );
    }
    if (order.payments.length || order.invoices.length) {
      // Две полные фразы, а не одна с подстановкой: подставленный кусок не
      // переводился бы вместе с остальным (common/i18n/uz-messages.ts).
      if (order.payments.length) {
        throw new BadRequestException(
          'Стоимость доставки нельзя изменить: заказ уже оплачен. Сумма к оплате осталась бы прежней, а документы разошлись бы с платежом.',
        );
      }
      throw new BadRequestException(
        'Стоимость доставки нельзя изменить: по заказу выставлен счёт. Сумма к оплате осталась бы прежней, а документы разошлись бы с платежом.',
      );
    }

    // Резерв кредитного лимита под отсрочку — на текущую сумму заказа. Занят он
    // при оформлении на прежнюю сумму, а освобождается оплатой или отменой по
    // текущей (orders/release.ts): без доплаты сюда покупатель до оплаты мог
    // набрать заказов сверх лимита, а оплата возвращала в лимит больше, чем
    // было занято.
    const delta = next - Number(order.total);
    const reserved = !!order.buyerId && order.paymentTerm !== PaymentTerm.PREPAY && !order.creditReleasedAt;
    await tx.order.update({ where: { id: orderId }, data: { total: next, deliveryCost } });
    if (reserved && delta) await tx.user.update({ where: { id: order.buyerId! }, data: { creditUsed: { increment: delta } } });
  }

  // Чью отправку правит вызывающий.
  //
  // Продавец — всегда свою: подставить чужой идентификатор он не может, потому
  // что берётся его собственный. Администратору достаётся первый продавец
  // заказа: он правит отправки как исключение, а выбирать конкретную ему пока
  // негде — интерфейса для этого нет, и придумывать параметр «за кого» до того,
  // как он понадобится, значит расширять API впустую.
  private async resolveSeller(orderId: string, user: AuthUser): Promise<string> {
    if (user.role !== UserRole.ADMIN) return user.id;
    const first = await this.prisma.orderItem.findFirst({
      where: { orderId },
      select: { sellerId: true },
      orderBy: { id: 'asc' },
    });
    if (!first) throw new NotFoundException('В заказе нет позиций');
    return first.sellerId;
  }

  private async assertOrderAccess(orderId: string, user: AuthUser, mutate: boolean) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!order) throw new NotFoundException('Order not found');
    if (user.role === UserRole.ADMIN) return;
    const isSeller = order.items.some((it) => it.sellerId === user.id);
    if (mutate) {
      if (!isSeller) throw new ForbiddenException('Not authorized');
    } else {
      const isBuyer = order.buyerId === user.id;
      if (!isSeller && !isBuyer) throw new ForbiddenException('Not authorized');
    }
  }

  private serialize(s: any) {
    return { ...s, cost: Number(s.cost) };
  }
}
