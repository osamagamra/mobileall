import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { NavBookMarksController } from './navbookmarks.controller';
import { FavoriteSchema } from './navbookmarks.schema';
import { NavBookService } from './navbookmarks.service';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),

    MongooseModule.forFeature([{ name: 'Favorite', schema: FavoriteSchema }]),
  ],
  providers: [
    NavBookService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [NavBookMarksController],
  exports: [NavBookService],
})
export class NavBookMarksModule {}
