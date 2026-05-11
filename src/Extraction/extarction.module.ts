import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { ExtarctionController } from 'src/Extraction/extarction.controller';
import { ExtarctionSchema } from 'src/Extraction/extarction.schema';
import { ExtarctionService } from 'src/Extraction/extarction.service';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    MongooseModule.forFeature([
      {
        name: 'Extarction',
        schema: ExtarctionSchema,
      },
    ]),
  ],
  providers: [
    ExtarctionService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [ExtarctionController],
  exports: [ExtarctionService],
})
export class ExtarctionModule {}
