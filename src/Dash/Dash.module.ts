import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DashController } from './Dash.controller';
import { DashSchema } from './Dash.schema';
import { DashService } from './Dash.service';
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
        name: 'Dash',
        schema: DashSchema,
      },
    ]),
    MongooseModule.forFeature([
      { name: 'Notification', schema: NotificationSchema },
    ]),
  ],
  providers: [
    DashService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [DashController],
  exports: [DashService],
})
export class DashModule {}
