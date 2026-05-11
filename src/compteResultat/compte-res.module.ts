import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CompteResSchema } from './compte-res.schema';
import { CompteResService } from './compte-res.service';
import { CompteResController } from './compte-res.controller';

import { NotificationSchema } from '../notification/notification.schema';
import { SocketModule } from 'src/socketIO/socket.module';
import { CRAModule } from 'src/CRA/cra.module';
import { VariableDePaieModule } from 'src/variableDePaie/variableDePaie.module';
import { variableDePaieConfigModule } from 'src/variableDePaieConfig/variableDePaieConfig.module';
import { UserModule } from 'src/user/user.module';
import { NoteFraisModule } from 'src/NoteFrais/NoteFrais.module';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { InvoiceModule } from 'src/invoice/Invoice.module';
import { BCModule } from 'src/configuration/BC/BC.module';
import { DashModule } from 'src/Dash/Dash.module';
import { DashCompResModule } from 'src/DashCompRes/DashCompRes.module';
import { DashCompResListener } from 'src/DashCompRes/DashCompRes.listener';
import { NotificationModule } from 'src/notification/notification.module';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    forwardRef(() => InvoiceModule),
    BCModule,
    DashModule,
    DashCompResModule,
    SocketModule,
    CRAModule,
    UserModule,
    VariableDePaieModule,
    variableDePaieConfigModule,
    NoteFraisModule,
    NotificationModule,
    MongooseModule.forFeature([{ name: 'CompteRes', schema: CompteResSchema }]),
    MongooseModule.forFeature([
      { name: 'Notification', schema: NotificationSchema },
    ]),
  ],

  providers: [
    CompteResService,
    DashCompResListener,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [CompteResController],
  exports: [CompteResService],
})
export class CompteResModule {}
