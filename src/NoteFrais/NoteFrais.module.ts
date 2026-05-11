import { Module } from '@nestjs/common';
import { NoteFraisController } from './NoteFrais.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { NoteFraisSchema } from './NoteFrais.schema';
import { NoteFraisService } from './NoteFrais.service';
import { NotificationSchema } from '../notification/notification.schema';
import { UserModule } from 'src/user/user.module';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { ComplianceAgentModule } from '../ComplianceAgent/ComplianceAgent.module';
import { NotificationModule } from 'src/notification/notification.module';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    UserModule,
    ComplianceAgentModule,
    NotificationModule,
    MongooseModule.forFeature([{ name: 'NoteFrais', schema: NoteFraisSchema }]),
    MongooseModule.forFeature([
      { name: 'Notification', schema: NotificationSchema },
    ]),
  ],
  providers: [
    NoteFraisService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [NoteFraisController],
  exports: [NoteFraisService],
})
export class NoteFraisModule {}
