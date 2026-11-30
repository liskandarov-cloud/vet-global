import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { OrderDocKind, UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { AlertsService } from '../alerts/alerts.service';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { invoiceNumberFor } from '../common/invoice-number';
import { fmt, shortId, tt, Text } from '../alerts/text';
import { OrdersService } from './orders.service';
import { paymentPurpose, vatOf } from './payment-purpose';
import { CreateOrderDocumentDto } from './dto/order-document.dto';

// Кто какие документы прикладывает: покупатель — платёжку, продавец — свои
// документы по поставке. «Прочее» — оба.
const BUYER_KINDS: OrderDocKind[] = [OrderDocKind.PAYMENT_ORDER, OrderDocKind.OTHER];
const SELLER_KINDS: OrderDocKind[] = [OrderDocKind.INVOICE_FACTURA, OrderDocKind.ACT, OrderDocKind.WAYBILL, OrderDocKind.CONTRACT, OrderDocKind.OTHER];

export const DOC_LABEL: Record<OrderDocKind, Text> = {
  PAYMENT_ORDER: tt('платёжное поручение', 'toʻlov topshiriqnomasi'),
  INVOICE_FACTURA: tt('счёт-фактуру', 'hisob-faktura'),
  ACT: tt('акт', 'dalolatnoma'),
  WAYBILL: tt('накладную', 'yuk xati'),
  CONTRACT: tt('договор', 'shartnoma'),
  OTHER: tt('документ', 'hujjat'),
};

@Injectable()
export class OrderDocumentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orders: OrdersService,
    private readonly storage: StorageService,
    private readonly alerts: AlertsService,
  ) {}

  // Кому и сколько платить: реквизиты, сумма и назначение платежа по каждому
  // продавцу заказа (у каждого свой счёт от своего юрлица). Продавцу — только
  // его часть.
  async payTo(id: string, user: AuthUser) {
    await this.orders.getOne(id, user); // доступ — по правилам заказа
    const order = await this.prisma.order.findUniqueOrThrow({
      where: { id },
      include: { items: true, shipments: true, invoices: true, transferPayments: true, documents: { where: { kind: OrderDocKind.PAYMENT_ORDER } } },
    });
    const split = this.orders.invoiceSplit(order);
    const parts = user.role === UserRole.SELLER ? split.filter((p) => p.sellerId === user.id) : split;
    const sellers = await this.prisma.user.findMany({
      where: { id: { in: parts.map((p) => p.sellerId) } },
      select: { id: true, company: true, fullName: true, inn: true, bankName: true, bankAccount: true, bankMfo: true, vatPayer: true },
    });
    return parts.map((p) => {
      const s = sellers.find((x) => x.id === p.sellerId);
      const inv = order.invoices.find((i) => i.sellerId === p.sellerId || (i.sellerId === '' && split.length === 1));
      const invoiceNumber = inv?.number ?? invoiceNumberFor(order, split.length === 1 ? null : p.sellerId);
      const vat = vatOf(p.total, !!s?.vatPayer);
      const paid = order.transferPayments.find((t) => t.sellerId === p.sellerId);
      const orders = order.documents.filter((d) => d.sellerId === p.sellerId);
      return {
        sellerId: p.sellerId,
        company: s?.company || s?.fullName || '',
        inn: s?.inn ?? null,
        bankName: s?.bankName ?? null,
        bankAccount: s?.bankAccount ?? null,
        bankMfo: s?.bankMfo ?? null,
        vatPayer: !!s?.vatPayer,
        requisitesComplete: !!(s?.inn && s?.bankAccount && s?.bankMfo),
        amount: p.total,
        vat,
        invoiceNumber,
        invoiceDate: order.createdAt,
        purpose: paymentPurpose({ invoiceNumber, invoiceDate: order.createdAt, orderNo: shortId(order.id).toUpperCase(), vat }),
        paidAt: paid?.paidAt ?? null,
        paymentOrderAt: orders.length ? orders[orders.length - 1].createdAt : null,
      };
    });
  }

  async list(id: string, user: AuthUser) {
    await this.orders.getOne(id, user);
    const docs = await this.prisma.orderDocument.findMany({
      where: { orderId: id, ...(user.role === UserRole.SELLER ? { sellerId: user.id } : {}) },
      orderBy: { createdAt: 'asc' },
    });
    return docs.map((d) => ({ ...d, amount: d.amount != null ? Number(d.amount) : null, mine: d.uploadedById === user.id }));
  }

  async create(id: string, user: AuthUser, dto: CreateOrderDocumentDto) {
    const order = await this.orders.getOne(id, user);
    const sellerIds = [...new Set((order.items as { sellerId: string }[]).map((it) => it.sellerId))];

    if (user.role === UserRole.SELLER && !SELLER_KINDS.includes(dto.kind)) throw new ForbiddenException('Продавец прикладывает документы по поставке, не платёжку');
    if (user.role === UserRole.BUYER && !BUYER_KINDS.includes(dto.kind)) throw new ForbiddenException('Покупатель прикладывает платёжку или прочий документ');
    // Продавец — всегда к своей части; покупатель и администратор указывают, к чьей.
    const sellerId = user.role === UserRole.SELLER ? user.id : (dto.sellerId ?? (sellerIds.length === 1 ? sellerIds[0] : undefined));
    if (!sellerId || !sellerIds.includes(sellerId)) throw new BadRequestException('Укажите продавца этого заказа');

    // Только наш закрытый файл, загруженный через /uploads?kind=document: иначе
    // в заказ можно было бы вложить ссылку на что угодно.
    // В S3 (локальный стенд) файл в бакете — достаточно, что ссылка наша, как у лицензий продавца.
    const file = await this.storage.readDbFile(dto.fileUrl);
    if (file ? !file.private : !this.storage.isOwnUrl(dto.fileUrl)) throw new BadRequestException('Загрузите файл через форму документов');

    const doc = await this.prisma.orderDocument.create({
      data: {
        orderId: id,
        sellerId,
        uploadedById: user.id,
        kind: dto.kind,
        fileUrl: dto.fileUrl,
        fileName: dto.fileName?.slice(0, 200) || file?.name || null,
        number: dto.number?.trim().slice(0, 60) || null,
        docDate: dto.docDate ? new Date(dto.docDate) : null,
        amount: dto.amount ?? null,
        note: dto.note?.trim().slice(0, 500) || null,
      },
    });
    void this.announce(order as { id: string; buyerId: string | null; buyerCompany?: string | null; buyerName: string }, doc, user).catch(() => undefined);
    return { ...doc, amount: doc.amount != null ? Number(doc.amount) : null, mine: true };
  }

  // Файл документа — участникам заказа: продавцу только по его части.
  async file(id: string, docId: string, user: AuthUser) {
    await this.orders.getOne(id, user);
    const doc = await this.prisma.orderDocument.findFirst({ where: { id: docId, orderId: id } });
    if (!doc || (user.role === UserRole.SELLER && doc.sellerId !== user.id)) throw new NotFoundException('Документ не найден');
    // null — файл в S3 (локальный стенд): контроллер отдаёт ссылку на него.
    return { doc, file: await this.storage.readDbFile(doc.fileUrl) };
  }

  // Убрать ошибочно приложенный файл может тот, кто его приложил, или администратор.
  async remove(id: string, docId: string, user: AuthUser) {
    await this.orders.getOne(id, user);
    const doc = await this.prisma.orderDocument.findFirst({ where: { id: docId, orderId: id } });
    if (!doc) throw new NotFoundException('Документ не найден');
    if (doc.uploadedById !== user.id && user.role !== UserRole.ADMIN) throw new ForbiddenException('Удалить может тот, кто приложил документ');
    await this.prisma.orderDocument.delete({ where: { id: docId } });
    await this.storage.removeDbFile(doc.fileUrl);
    return { ok: true };
  }

  // Платёжка → продавцу (с кнопкой «Оплата получена» в Telegram); документ
  // продавца → покупателю.
  private async announce(
    order: { id: string; buyerId: string | null; buyerCompany?: string | null; buyerName: string },
    doc: { kind: OrderDocKind; sellerId: string; amount: unknown; number: string | null },
    user: AuthUser,
  ) {
    const no = shortId(order.id);
    const url = `/orders/${order.id}`;
    if (doc.kind === OrderDocKind.PAYMENT_ORDER) {
      const sum = doc.amount != null ? ` на ${fmt(Number(doc.amount))} сум` : '';
      const sumUz = doc.amount != null ? ` ${fmt(Number(doc.amount))} soʻm` : '';
      const buyer = order.buyerCompany || order.buyerName;
      await this.alerts.notify(doc.sellerId, {
        title: tt(`Заказ #${no}: покупатель приложил платёжку`, `#${no} buyurtma: xaridor toʻlov topshiriqnomasini biriktirdi`),
        body: tt(
          `${buyer} — платёжное поручение${doc.number ? ` № ${doc.number}` : ''}${sum}. Проверьте поступление на расчётный счёт и подтвердите оплату.`,
          `${buyer} — toʻlov topshiriqnomasi${doc.number ? ` № ${doc.number}` : ''}${sumUz}. Hisob raqamingizga tushganini tekshiring va toʻlovni tasdiqlang.`,
        ),
        url,
        actions: [{ text: tt('✅ Оплата получена', '✅ Toʻlov olindi'), data: `tp:${order.id}` }],
      });
      return;
    }
    if (order.buyerId && user.id !== order.buyerId) {
      const seller = await this.prisma.user.findUnique({ where: { id: doc.sellerId }, select: { company: true, fullName: true } });
      const who = seller?.company || seller?.fullName || '';
      const label = DOC_LABEL[doc.kind] as { ru: string; uz: string };
      const num = doc.number ? ` № ${doc.number}` : '';
      await this.alerts.notify(order.buyerId, {
        title: tt(`Заказ #${no}: новый документ`, `#${no} buyurtma: yangi hujjat`),
        body: tt(`${who || 'Продавец'} приложил ${label.ru}${num}.`, `${who || 'Sotuvchi'} ${label.uz}${num} biriktirdi.`),
        url,
      });
    }
  }
}
