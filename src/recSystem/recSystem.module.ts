import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RecSystemController } from './recSystem.controller';
import { RecSystemSchema } from './recSystem.schema';
import { RecSystemService } from './recSystem.service';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),

    MongooseModule.forFeature([{ name: 'RecSystem', schema: RecSystemSchema }]),
  ],
  providers: [
    RecSystemService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [RecSystemController],
  exports: [RecSystemService],
})
export class RecSystemModule {}
