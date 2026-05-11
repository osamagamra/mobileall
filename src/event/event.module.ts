import { Module } from '@nestjs/common';
import { EventController } from './event.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { EventSchema } from './event.schema';
import { EventService } from './event.service';
import { NotificationSchema } from '../notification/notification.schema';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    MongooseModule.forFeature([{ name: 'Event', schema: EventSchema }]),
    MongooseModule.forFeature([
      { name: 'Notification', schema: NotificationSchema },
    ]),
  ],
  providers: [
    EventService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [EventController],
  exports: [EventService],
})
export class EventModule {}
