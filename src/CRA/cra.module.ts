import { forwardRef, Module } from '@nestjs/common';
import { CRAService } from './cra.service';
import { CRAController } from './cra.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { craSchema } from './cra.schema';
import { NotificationSchema } from '../notification/notification.schema';
import { UserModule } from 'src/user/user.module';
import { variableDePaieConfigModule } from 'src/variableDePaieConfig/variableDePaieConfig.module';
import { NoteFraisModule } from 'src/NoteFrais/NoteFrais.module';
import { VariableDePaieModule } from 'src/variableDePaie/variableDePaie.module';
import { CRAConfigModule } from 'src/configuration/CRAconfig/craConfig.module';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { PaymentModule } from 'src/payment/payment.module';
import { GlobalVarModule } from 'src/configuration/globalVariableSettings/globalVar.module';
import { CompteResService } from 'src/compteResultat/compte-res.service';
import { CompteResModule } from 'src/compteResultat/compte-res.module';
import { CompteResSchema } from 'src/compteResultat/compte-res.schema';
import { BCModule } from 'src/configuration/BC/BC.module';
import { NotificationModule } from 'src/notification/notification.module';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    UserModule,
    CRAConfigModule,
    variableDePaieConfigModule,
    NoteFraisModule,
    VariableDePaieModule,
    GlobalVarModule,
    PaymentModule,
    NotificationModule,
    forwardRef(() => BCModule),
    MongooseModule.forFeature([
      {
        name: 'CRA',
        schema: craSchema,
      },
    ]),
    MongooseModule.forFeature([
      {
        name: 'CompteRes',
        schema: CompteResSchema,
      },
    ]),
    MongooseModule.forFeature([
      { name: 'Notification', schema: NotificationSchema },
    ]),
  ],
  providers: [
    CRAService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [CRAController],
  exports: [CRAService],
})
export class CRAModule {}
