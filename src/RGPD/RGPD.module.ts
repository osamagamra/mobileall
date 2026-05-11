import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RGPDController } from './RGPD.controller';
import { RGPDSchema } from './RGPD.schema';
import { RGPDService } from './RGPD.service';
import { UserModule } from '../user/user.module';
import { NotificationSchema } from '../notification/notification.schema';
import { SocketModule } from 'src/socketIO/socket.module';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),

    SocketModule,
    UserModule,
    MongooseModule.forFeature([
      {
        name: 'RGPD',
        schema: RGPDSchema,
      },
    ]),
    MongooseModule.forFeature([
      { name: 'Notification', schema: NotificationSchema },
    ]),
  ],
  providers: [
    RGPDService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [RGPDController],
  exports: [RGPDService],
})
export class RGPDModule {}
