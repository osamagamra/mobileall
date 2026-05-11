import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UserflowService } from './userflow.service';
import { UserflowController } from './userflow.controller';
import { UserflowSchema } from './userflow.schema';
import { FlowSchema } from 'src/flow/flow.schema';
import { CooptationSchema } from 'src/cooptation/cooptation.schema';
import { NotificationSchema } from '../notification/notification.schema';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { NotificationModule } from 'src/notification/notification.module';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    NotificationModule,
    MongooseModule.forFeature([{ name: 'Userflow', schema: UserflowSchema }]),
    MongooseModule.forFeature([{ name: 'Flow', schema: FlowSchema }]),
    MongooseModule.forFeature([
      {
        name: 'cooptation',
        schema: CooptationSchema,
      },
    ]),
    MongooseModule.forFeature([
      { name: 'Notification', schema: NotificationSchema },
    ]),
  ],
  providers: [
    UserflowService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [UserflowController],
  exports: [UserflowService],
})
export class UserflowModule {}
