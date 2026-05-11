import { Module } from '@nestjs/common';
import { postesService } from './postes.service';
import { postesController } from './postes.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { postesSchema } from './postes.schema';
import { CommentModule } from 'src/PosteComments/postesComments.module';
import { NotificationModule } from '../notification/notification.module';
import { UserModule } from '../user/user.module';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    CommentModule,
    NotificationModule,
    UserModule,
    MongooseModule.forFeature([
      {
        name: 'postes',
        schema: postesSchema,
      },
    ]),
  ],
  providers: [
    postesService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [postesController],
  exports: [postesService],
})
export class postesModule {}
