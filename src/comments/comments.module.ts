import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { commentsController } from './comments.controller';
import { CommentSchema } from './comments.schema';
import { CommentsService } from './comments.service';
import { NotificationSchema } from '../notification/notification.schema';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { NotificationModule } from 'src/notification/notification.module';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    NotificationModule,
    MongooseModule.forFeature([
      {
        name: 'Comments',
        schema: CommentSchema,
      },
    ]),
    MongooseModule.forFeature([
      { name: 'Notification', schema: NotificationSchema },
    ]),
  ],
  providers: [
    CommentsService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [commentsController],
  exports: [CommentsService],
})
export class CommentModule {}
