import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CooptEngineController } from './coopt-engine.controller';
import { CooptEngineService } from './coopt-engine.service';
import { CooptEngineSchema } from './coopt-engine.schema';
import { CooptationModule } from '../cooptation/cooptation.module';
import { CooptEngineSettingsModule } from 'src/coopt-engine-settings/coopt-engine-settings.module';
import { CRAModule } from 'src/CRA/cra.module';
import { UserModule } from 'src/user/user.module';
import { NotificationSchema } from '../notification/notification.schema';
import { EndOfOfferProcessModule } from 'src/endOfOfferProcess/endOfOfferProcess.module';
import { CagnotteModule } from 'src/cagnotte/cagnotte.module';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { NotificationModule } from 'src/notification/notification.module';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    forwardRef(() => EndOfOfferProcessModule),
    CooptationModule,
    forwardRef(() => CagnotteModule),
    CRAModule,
    UserModule,
    CooptEngineSettingsModule,
    NotificationModule,
    MongooseModule.forFeature([
      {
        name: 'CooptEngine',
        schema: CooptEngineSchema,
      },
    ]),
    MongooseModule.forFeature([
      { name: 'Notification', schema: NotificationSchema },
    ]),
  ],
  providers: [
    CooptEngineService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  exports: [CooptEngineService],
  controllers: [CooptEngineController],
})
export class CooptEngineModule {}
