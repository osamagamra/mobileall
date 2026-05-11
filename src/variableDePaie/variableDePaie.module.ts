import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { VariableDePaieController } from './variableDePaie.controller';
import { VariableDePaieSchema } from './variableDePaie.schema';
import { VariableDePaieService } from './variableDePaie.service';
import { UserModule } from '../user/user.module';
import { NotificationSchema } from '../notification/notification.schema';
import { SocketModule } from 'src/socketIO/socket.module';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { NotificationModule } from 'src/notification/notification.module';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),

    SocketModule,
    UserModule,
    NotificationModule,
    MongooseModule.forFeature([
      {
        name: 'VariableDePaie',
        schema: VariableDePaieSchema,
      },
    ]),
    MongooseModule.forFeature([
      { name: 'Notification', schema: NotificationSchema },
    ]),
  ],
  providers: [
    VariableDePaieService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [VariableDePaieController],
  exports: [VariableDePaieService],
})
export class VariableDePaieModule {}
