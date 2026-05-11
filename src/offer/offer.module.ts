import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { OfferController } from './offer.controller';
import { OfferSchema } from './offer.schema';
import { OfferService } from './offer.service';
import { NotificationSchema } from '../notification/notification.schema';
import { CompanyModule } from 'src/company/company.module';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),

    CompanyModule,
    MongooseModule.forFeature([{ name: 'Offer', schema: OfferSchema }]),
    MongooseModule.forFeature([
      { name: 'Notification', schema: NotificationSchema },
    ]),
  ],
  providers: [
    OfferService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [OfferController],
  exports: [OfferService],
})
export class OfferModule {}
