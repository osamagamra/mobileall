import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { legalDocController } from './legalDoc.controller';
import { legalDocSchema } from './legalDoc.schema';
import { legalDocService } from './legalDoc.service';
import { UserModule } from '../user/user.module';
import { NotificationSchema } from '../notification/notification.schema';
import { SocketModule } from 'src/socketIO/socket.module';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { ParListModule } from 'src/configuration/parListSelect/parList.module';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    SocketModule,
    UserModule,
    ParListModule,
    MongooseModule.forFeature([
      {
        name: 'legalDoc',
        schema: legalDocSchema,
      },
    ]),
    MongooseModule.forFeature([
      { name: 'Notification', schema: NotificationSchema },
    ]),
  ],
  providers: [
    legalDocService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [legalDocController],
  exports: [legalDocService],
})
export class legalDocModule {}
