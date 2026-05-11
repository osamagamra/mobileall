import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { InterviewController } from './interview.controller';
import { InterviewSchema } from './interview.schema';
import { InterviewService } from './interview.service';
import { NotificationSchema } from '../notification/notification.schema';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { NotificationModule } from 'src/notification/notification.module';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    NotificationModule,
    MongooseModule.forFeature([{ name: 'Interview', schema: InterviewSchema }]),
    MongooseModule.forFeature([
      { name: 'Notification', schema: NotificationSchema },
    ]),
  ],

  providers: [
    InterviewService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [InterviewController],
  exports: [InterviewService],
})
export class InterviewModule {}
