import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Res, UseGuards } from '@nestjs/common';
import { Audit } from '../audit/audit.decorator';
import { Response } from 'express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { OrderStatus, UserRole } from '@prisma/client';
import { OrdersService } from './orders.service';
import { CreateOrderDto, UpdateStatusDto } from './dto/order.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';
import { ExcelService } from '../documents/excel.service';

@ApiTags('orders')
@Controller('orders')
export class OrdersController {
  constructor(
    private readonly orders: OrdersService,
    private readonly excel: ExcelService,
  ) {}

  // Заказ — только после входа. Гостевой заказ был тупиком (оплатить и
  // отследить его гость не мог: платёж требует входа) и дырой: без входа
  // можно было списать остаток любого товара и засыпать продавцов заказами.
  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  create(@Body() dto: CreateOrderDto, @CurrentUser() user: AuthUser) {
    return this.orders.create(dto, user);
  }

  @Get()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  list(@CurrentUser() user: AuthUser, @Query('status') status?: OrderStatus) {
    return this.orders.list(user, status);
  }

  // Excel export of the caller's orders (buyer purchases / seller sales).
  @Get('export')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  async export(@CurrentUser() user: AuthUser, @Res() res: Response) {
    const orders = await this.orders.list(user);
    const rows = orders.map((o) => ({
      id: o.id.slice(0, 8),
      date: new Date(o.createdAt).toLocaleDateString('ru-RU'),
      buyer: o.buyerName,
      company: o.buyerCompany ?? '',
      status: o.status,
      itemsCount: o.items?.length ?? 0,
      subtotal: o.subtotal,
      total: o.total,
    }));
    const buffer = await this.excel.sheet(
      'Заказы',
      [
        { header: '№', key: 'id', width: 12 },
        { header: 'Дата', key: 'date', width: 14 },
        { header: 'Покупатель', key: 'buyer', width: 24 },
        { header: 'Компания', key: 'company', width: 24 },
        { header: 'Статус', key: 'status', width: 14 },
        { header: 'Позиций', key: 'itemsCount', width: 10 },
        { header: 'Сумма позиций', key: 'subtotal', width: 16 },
        { header: 'Итого', key: 'total', width: 16 },
      ],
      rows,
    );
    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="orders.xlsx"',
    });
    res.send(buffer);
  }

  // Акт сверки с контрагентом: список сторон и сам акт (Excel) за период.
  @Get('reconciliation/parties')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BUYER, UserRole.SELLER)
  reconciliationParties(@CurrentUser() user: AuthUser) {
    return this.orders.reconciliationParties(user);
  }

  @Get('reconciliation')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BUYER, UserRole.SELLER)
  async reconciliation(
    @CurrentUser() user: AuthUser,
    @Query('with') other: string,
    @Query('from') from: string | undefined,
    @Query('to') to: string | undefined,
    @Res() res: Response,
  ) {
    const { buffer, filename } = await this.orders.reconciliation(user, other, from, to);
    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${filename}"`,
    });
    res.send(buffer);
  }

  @Get(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  getOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.orders.getOne(id, user);
  }

  @Patch(':id/status')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SELLER, UserRole.ADMIN)
  updateStatus(@Param('id') id: string, @Body() dto: UpdateStatusDto, @CurrentUser() user: AuthUser) {
    return this.orders.updateStatus(id, dto.status, user);
  }

  // Продавец подтверждает наличие по предзаказу «под заказ» → открывает оплату.
  @Post(':id/confirm-availability')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SELLER, UserRole.ADMIN)
  confirmAvailability(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.orders.confirmAvailability(id, user);
  }

  // Продавец: оплата по его счёту пришла перечислением.
  @Post(':id/transfer-paid')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SELLER)
  markTransferPaid(@Param('id') id: string, @CurrentUser() user: AuthUser, @Body('paidAt') paidAt?: string) {
    return this.orders.markTransferPaid(id, user, paidAt);
  }

  // Продавец снимает свою отметку об оплате (в течение суток).
  @Delete(':id/transfer-paid')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SELLER)
  unmarkTransferPaid(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.orders.unmarkTransferPaid(id, user);
  }

  // Удаление заказа (только админ) — чистка тестовых/ошибочных заказов.
  @Audit('order.delete', 'Order')
  @Delete(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  remove(@Param('id') id: string) {
    return this.orders.remove(id);
  }

  // Streams the invoice PDF (счёт на оплату).
  @Get(':id/invoice')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  async invoice(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Res() res: Response,
    // Чей счёт. Продавцу указывать не нужно — ему выдаётся свой; покупателю и
    // администратору нужен, когда в заказе несколько поставщиков: счёт один на
    // всех выставлялся бы от чужого имени.
    @Query('sellerId') sellerId?: string,
  ) {
    const { buffer, number } = await this.orders.invoicePdf(id, user, sellerId);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="invoice-${number}.pdf"`,
    });
    res.send(buffer);
  }
}
