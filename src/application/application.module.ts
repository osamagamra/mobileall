import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ApplicationController } from 'src/application/application.controller';
import { ApplicationSchema } from 'src/application/application.schema';
import { ApplicationService } from 'src/application/application.service';
import { UserModule } from 'src/user/user.module';
import { NotificationSchema } from 'src/notification/notification.schema';
import { SocketModule } from 'src/socketIO/socket.module';

import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { OfferSchema } from 'src/offer/offer.schema';
import { NotificationModule } from 'src/notification/notification.module';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    SocketModule,
    UserModule,
    NotificationModule,
    MongooseModule.forFeature([{ name: 'Offer', schema: OfferSchema }]),

    MongooseModule.forFeature([
      {
        name: 'application',
        schema: ApplicationSchema,
      },
    ]),
    MongooseModule.forFeature([
      { name: 'Notification', schema: NotificationSchema },
    ]),
  ],
  providers: [
    ApplicationService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [ApplicationController],
  exports: [ApplicationService],
})
export class ApplicationModule {}
