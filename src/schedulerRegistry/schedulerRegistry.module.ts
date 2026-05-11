import { Module } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { SchedulerRegistryService } from './schedulerRegistry.service';
import { SchedulerRegistryController } from './schedulerRegistry.controller';
@Module({
  imports: [CacheModule.register({ ttl: 60000, max: 200 })],
  providers: [
    SchedulerRegistryService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [SchedulerRegistryController],
  exports: [SchedulerRegistryService],
})
export class SchedulerRegistryModule {}
