import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { InvoiceController } from 'src/invoice/Invoice.controller';
import { InvoicesSchema } from 'src/invoice/Invoice.schema';
import { InvoiceService } from 'src/invoice/Invoice.service';
import { UserModule } from 'src/user/user.module';
import { NotificationSchema } from 'src/notification/notification.schema';
import { ConsumerService } from 'src/kafka/consumer.service';
import { PaymentSchema } from 'src/payment/payment.schema';
import { CompteResModule } from 'src/compteResultat/compte-res.module';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { CRAModule } from 'src/CRA/cra.module';
import { CRAConfigModule } from 'src/configuration/CRAconfig/craConfig.module';
import { NoteFraisModule } from 'src/NoteFrais/NoteFrais.module';
import { InvoiceSettingsModule } from 'src/configuration/InvoiceSettings/invoiceSettings.module';
import { SocketModule } from 'src/socketIO/socket.module';
import { DashModule } from 'src/Dash/Dash.module';
import { variableDePaieConfigModule } from 'src/variableDePaieConfig/variableDePaieConfig.module';
import { NotificationModule } from 'src/notification/notification.module';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    forwardRef(() => CompteResModule),
    UserModule,
    SocketModule,
    DashModule,
    CRAModule,
    CRAConfigModule,
    NoteFraisModule,
    InvoiceSettingsModule,
    variableDePaieConfigModule,
    NotificationModule,
    //CompteResModule,
    MongooseModule.forFeature([
      {
        name: 'Invoice',
        schema: InvoicesSchema,
      },
    ]),
    MongooseModule.forFeature([
      { name: 'Notification', schema: NotificationSchema },
    ]),
    MongooseModule.forFeature([{ name: 'Payment', schema: PaymentSchema }]),
  ],
  providers: [
    InvoiceService,
    ConsumerService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [InvoiceController],
  exports: [InvoiceService, ConsumerService],
})
export class InvoiceModule {}
