import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CvtechController } from './cvtech.controller';
import { CvtechSchema } from './cvtech.schema';
import { CvtechService } from './cvtech.service';
import { OfferSchema } from 'src/offer/offer.schema';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    MongooseModule.forFeature([{ name: 'Cvtech', schema: CvtechSchema }]),
    MongooseModule.forFeature([{ name: 'Offer', schema: OfferSchema }]),
  ],
  providers: [
    CvtechService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [CvtechController],
  exports: [CvtechService],
})
export class CvtechModule {}
