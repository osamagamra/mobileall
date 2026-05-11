import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { InstanceController } from './Instance.controller';
import { InstanceSchema } from './Instance.schema';
import { InstanceService } from './Instance.service';
import { UserModule } from '../user/user.module';
import { NotificationSchema } from '../notification/notification.schema';
import { SocketModule } from 'src/socketIO/socket.module';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { ParListModule } from 'src/configuration/parListSelect/parList.module';
import { GlobalVarModule } from 'src/configuration/globalVariableSettings/globalVar.module';
import { BaremeKMModule } from 'src/BaremeKM/BaremeKM.module';
import { InvoiceSettingsModule } from 'src/configuration/InvoiceSettings/invoiceSettings.module';
import { EmailModule } from 'src/emails/email.module';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),

    SocketModule,
    UserModule,
    ParListModule,
    GlobalVarModule,
    BaremeKMModule,
    EmailModule,
    InvoiceSettingsModule,
    MongooseModule.forFeature([
      {
        name: 'Instance',
        schema: InstanceSchema,
      },
    ]),
    MongooseModule.forFeature([
      { name: 'Notification', schema: NotificationSchema },
    ]),
  ],
  providers: [
    InstanceService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [InstanceController],
  exports: [InstanceService],
})
export class InstanceModule {}
