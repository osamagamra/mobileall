import { Module } from '@nestjs/common';
import { BaremeKMController } from './BaremeKM.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { BaremeKMSchema } from './BaremeKM.schema';
import { BaremeKMService } from './BaremeKM.service';
import { NotificationSchema } from '../notification/notification.schema';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { CacheInterceptor } from '@nestjs/cache-manager';
@Module({
  imports: [
    MongooseModule.forFeature([{ name: 'BaremeKM', schema: BaremeKMSchema }]),
    MongooseModule.forFeature([
      { name: 'Notification', schema: NotificationSchema },
    ]),
  ],
  providers: [BaremeKMService],
  controllers: [BaremeKMController],
  exports: [BaremeKMService],
})
export class BaremeKMModule {}
