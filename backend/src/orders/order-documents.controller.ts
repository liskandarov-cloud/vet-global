import { Body, Controller, Delete, Get, Param, Post, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';
import { OrderDocumentsService } from './order-documents.service';
import { CreateOrderDocumentDto } from './dto/order-document.dto';

// Оплата переводом и документы сделки по заказу.
@ApiTags('orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('orders/:id')
export class OrderDocumentsController {
  constructor(private readonly docs: OrderDocumentsService) {}

  // Реквизиты, сумма и назначение платежа по каждому продавцу заказа.
  @Get('pay-to')
  payTo(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.docs.payTo(id, user);
  }

  @Get('documents')
  list(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.docs.list(id, user);
  }

  @Post('documents')
  create(@Param('id') id: string, @CurrentUser() user: AuthUser, @Body() dto: CreateOrderDocumentDto) {
    return this.docs.create(id, user, dto);
  }

  @Get('documents/:docId/file')
  async file(@Param('id') id: string, @Param('docId') docId: string, @CurrentUser() user: AuthUser, @Res() res: Response) {
    const { doc, file } = await this.docs.file(id, docId, user);
    if (!file) return res.redirect(doc.fileUrl);
    const name = encodeURIComponent(doc.fileName || file.name || 'document');
    res.set({
      'Content-Type': file.mime,
      'Content-Length': String(file.size),
      'Content-Disposition': `inline; filename*=UTF-8''${name}`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    res.send(Buffer.from(file.data));
  }

  @Delete('documents/:docId')
  remove(@Param('id') id: string, @Param('docId') docId: string, @CurrentUser() user: AuthUser) {
    return this.docs.remove(id, docId, user);
  }
}
