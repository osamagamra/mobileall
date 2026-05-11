import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { QualificationsController } from './qualification.controller';
import { Qualificationschema } from './qualification.schema';
import { QualificationsService } from './qualification.service';
import { NotificationSchema } from '../notification/notification.schema';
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
        name: 'Qualifications',
        schema: Qualificationschema,
      },
    ]),
    MongooseModule.forFeature([
      { name: 'Notification', schema: NotificationSchema },
    ]),
  ],
  providers: [
    QualificationsService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [QualificationsController],
  exports: [QualificationsService],
})
export class QualificationModule {}
