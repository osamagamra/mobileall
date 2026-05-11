import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DashCompResController } from './DashCompRes.controller';
import { DashCompResSchema } from './DashCompRes.schema';
import { DashCompResService } from './DashCompRes.service';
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
        name: 'DashCompRes',
        schema: DashCompResSchema,
      },
    ]),
    MongooseModule.forFeature([
      { name: 'Notification', schema: NotificationSchema },
    ]),
  ],
  providers: [
    DashCompResService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [DashCompResController],
  exports: [DashCompResService],
})
export class DashCompResModule {}
