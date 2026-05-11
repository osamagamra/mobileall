import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CooptationModule } from '../cooptation/cooptation.module';
import { CooptTreeController } from './coopt-tree.controller';
import { CooptTreeSchema } from './coopt-tree.schema';
import { CooptTreeService } from './coopt-tree.service';
import { NotificationSchema } from '../notification/notification.schema';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { NotificationModule } from 'src/notification/notification.module';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    CooptationModule,
    NotificationModule,
    MongooseModule.forFeature([
      {
        name: 'CooptTree',
        schema: CooptTreeSchema,
      },
    ]),
    MongooseModule.forFeature([
      { name: 'Notification', schema: NotificationSchema },
    ]),
  ],
  providers: [
    CooptTreeService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  exports: [CooptTreeService],
  controllers: [CooptTreeController],
})
export class CooptTreeModule {}
