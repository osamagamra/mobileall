import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ApplicationUserflowService } from 'src/applicationUserFlow/Applicationuserflow.service';
import { ApplicationUserflowController } from 'src/applicationUserFlow/Applicationuserflow.controller';
import { ApplicationUserflowSchema } from 'src/applicationUserFlow/Applicationuserflow.schema';
import { FlowSchema } from 'src/flow/flow.schema';
import { NotificationSchema } from 'src/notification/notification.schema';
import { ApplicationSchema } from 'src/application/application.schema';
import { ApplicationFlowSchema } from 'src/applicationFlow/Applicationflow.schema';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { NotificationModule } from 'src/notification/notification.module';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    NotificationModule,
    MongooseModule.forFeature([
      { name: 'ApplicationUserflow', schema: ApplicationUserflowSchema },
    ]),
    MongooseModule.forFeature([{ name: 'Flow', schema: FlowSchema }]),
    MongooseModule.forFeature([
      {
        name: 'application',
        schema: ApplicationSchema,
      },
    ]),
    MongooseModule.forFeature([
      { name: 'ApplicationFlow', schema: ApplicationFlowSchema },
    ]),
    MongooseModule.forFeature([
      { name: 'Notification', schema: NotificationSchema },
    ]),
  ],
  providers: [
    ApplicationUserflowService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [ApplicationUserflowController],
  exports: [ApplicationUserflowService],
})
export class ApplicationUserflowModule {}
