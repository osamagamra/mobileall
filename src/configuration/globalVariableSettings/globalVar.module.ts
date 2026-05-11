import { Module } from '@nestjs/common';
import { GlobalVarService } from './globalVar.service';
import { GlobalVarController } from './globalVar.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { globalVarSchema } from './globalVar.schema';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    MongooseModule.forFeature([
      {
        name: 'GlobalVar',
        schema: globalVarSchema,
      },
    ]),
  ],
  providers: [
    GlobalVarService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [GlobalVarController],
  exports: [GlobalVarService],
})
export class GlobalVarModule {}
