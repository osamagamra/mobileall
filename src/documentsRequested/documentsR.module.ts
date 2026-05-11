import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { documentsRController } from './documentsR.controller';
import { documentsRSchema } from './documentsR.schema';
import { DocumentsRService } from './documentsR.service';
import { NotificationSchema } from 'src/notification/notification.schema';
import { UserModule } from 'src/user/user.module';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { NotificationModule } from 'src/notification/notification.module';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    UserModule,
    NotificationModule,
    MongooseModule.forFeature([
      { name: 'documentsR', schema: documentsRSchema },
    ]),
    MongooseModule.forFeature([
      { name: 'Notification', schema: NotificationSchema },
    ]),
  ],
  providers: [
    DocumentsRService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [documentsRController],
  exports: [DocumentsRService],
})
export class documentsRModule {}
