import { Module } from '@nestjs/common';

import { MongooseModule } from '@nestjs/mongoose';

import { craConfigSchema } from './craConfig.schema';
import { CraConfigService } from './craConfig.service';
import { craConfigController } from './craConfig.controller';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { CompanyModule } from 'src/company/company.module';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    CompanyModule,
    MongooseModule.forFeature([
      {
        name: 'CraConfig',
        schema: craConfigSchema,
      },
    ]),
  ],
  providers: [
    CraConfigService,

    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [craConfigController],
  exports: [CraConfigService],
})
export class CRAConfigModule {}
