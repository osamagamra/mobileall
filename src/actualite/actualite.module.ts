import { Module } from '@nestjs/common';
import { ActualiteService } from './actualite.service';
import { ActualiteController } from './actualite.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { actualiteSchema } from './actualite.schema';
import { CommentModule } from 'src/comments/comments.module';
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
        name: 'Actualite',
        schema: actualiteSchema,
      },
    ]),
  ],
  providers: [
    ActualiteService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [ActualiteController],
  exports: [ActualiteService],
})
export class ActualiteModule {}
