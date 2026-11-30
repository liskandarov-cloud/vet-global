import { Module } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { OrderReleaseService } from './order-release.service';
import { OrdersController } from './orders.controller';
import { OrderDocumentsController } from './order-documents.controller';
import { OrderDocumentsService } from './order-documents.service';
import { AlertsModule } from '../alerts/alerts.module';
import { DeliveryModule } from '../delivery/delivery.module';

@Module({
  imports: [AlertsModule, DeliveryModule],
  controllers: [OrdersController, OrderDocumentsController],
  providers: [OrdersService, OrderReleaseService, OrderDocumentsService],
  exports: [OrdersService, OrderReleaseService],
})
export class OrdersModule {}
