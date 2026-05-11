import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PaymentController } from './payment.controller';
import { PaymentSchema } from './payment.schema';
import { PaymentService } from './payment.service';
import { CagnotteSchema } from './../cagnotte/cagnotte.schema';
import { InvoicesSchema } from 'src/invoice/Invoice.schema';
import { NotificationSchema } from '../notification/notification.schema';
import { ExtarctionSchema } from 'src/Extraction/extarction.schema';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { NotificationModule } from 'src/notification/notification.module';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    NotificationModule,
    MongooseModule.forFeature([
      {
        name: 'Payment',
        schema: PaymentSchema,
      },
      {
        name: 'Cagnotte',
        schema: CagnotteSchema,
      },
      {
        name: 'Extarction',
        schema: ExtarctionSchema,
      },
    ]),
    MongooseModule.forFeature([
      { name: 'Notification', schema: NotificationSchema },
    ]),
  ],
  providers: [
    PaymentService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [PaymentController],
  exports: [PaymentService],
})
export class PaymentModule {}
