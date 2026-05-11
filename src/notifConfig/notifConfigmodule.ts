import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { notifConfigController } from './notifConfigcontroller';
import { notifConfigSchema } from './notifConfig.schema';
import { notifConfigService } from './notifConfig.service';
import { SocketModule } from 'src/socketIO/socket.module';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';

@Module({
  imports: [
    CacheModule.register(),
    SocketModule,
    MongooseModule.forFeature([
      {
        name: 'notifConfig',
        schema: notifConfigSchema,
      },
    ]),
  ],
  providers: [
    notifConfigService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [notifConfigController],
  exports: [notifConfigService],
})
export class notifConfigModule {}
