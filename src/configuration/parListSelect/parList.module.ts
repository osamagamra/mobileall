import { Module } from '@nestjs/common';
import { ParListService } from './parList.service';
import { ParListController } from './parList.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { parListSchema } from './parList.schema';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    MongooseModule.forFeature([
      {
        name: 'ParList',
        schema: parListSchema,
      },
    ]),
  ],
  providers: [
    ParListService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [ParListController],
  exports: [ParListService],
})
export class ParListModule {}
