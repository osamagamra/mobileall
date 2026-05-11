import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { FlowService } from './flow.service';
import { FlowController } from './flow.controller';
import { FlowSchema } from './flow.schema';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    MongooseModule.forFeature([{ name: 'Flow', schema: FlowSchema }]),
  ],
  providers: [
    FlowService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [FlowController],
  exports: [FlowService],
})
export class FlowModule {}
