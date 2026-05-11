import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { postesCommentsController } from './postesComments.controller';
import { postesCommentschema } from './postesComments.schema';
import { postesCommentsService } from './postesCommentsservice';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),

    MongooseModule.forFeature([
      {
        name: 'postesComments',
        schema: postesCommentschema,
      },
    ]),
  ],
  providers: [
    postesCommentsService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [postesCommentsController],
  exports: [postesCommentsService],
})
export class CommentModule {}
