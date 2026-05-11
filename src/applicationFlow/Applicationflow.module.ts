import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ApplicationFlowSchema } from 'src/applicationFlow/Applicationflow.schema';
import { ApplicationFlowService } from 'src/applicationFlow/Applicationflow.service';
import { ApplicationFlowController } from 'src/applicationFlow/Applicationflow.controller';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    MongooseModule.forFeature([
      { name: 'ApplicationFlow', schema: ApplicationFlowSchema },
    ]),
  ],
  providers: [
    ApplicationFlowService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [ApplicationFlowController],
  exports: [ApplicationFlowService],
})
export class ApplicationFlowModule {}
