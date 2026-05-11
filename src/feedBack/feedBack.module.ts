import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { feedBackController } from './feedBack.controller';
import { feedBackSchema } from './feedBack.schema';
import { feedBackService } from './feedBack.service';
import { NotificationSchema } from 'src/notification/notification.schema';
import { UserModule } from 'src/user/user.module';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { NotificationModule } from 'src/notification/notification.module';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    UserModule,
    NotificationModule,
    MongooseModule.forFeature([{ name: 'feedBack', schema: feedBackSchema }]),
    MongooseModule.forFeature([
      { name: 'Notification', schema: NotificationSchema },
    ]),
  ],
  providers: [
    feedBackService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [feedBackController],
  exports: [feedBackService],
})
export class feedBackModule {}
