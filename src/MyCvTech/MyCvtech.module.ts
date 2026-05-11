import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MyCvtechController } from './MyCvtech.controller';
import { MyCvtechSchema } from './MyCvtech.schema';
import { MyCvtechService } from './MyCvtech.service';
import { OfferSchema } from 'src/offer/offer.schema';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),

    MongooseModule.forFeature([{ name: 'MyCvtech', schema: MyCvtechSchema }]),
    MongooseModule.forFeature([{ name: 'Offer', schema: OfferSchema }]),
  ],
  providers: [
    MyCvtechService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [MyCvtechController],
  exports: [MyCvtechService],
})
export class MyCvtechModule {}
