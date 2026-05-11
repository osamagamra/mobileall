import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CooptationController } from './cooptation.controller';
import { CooptationSchema } from './cooptation.schema';
import { CooptationService } from './cooptation.service';
import { UserModule } from '../user/user.module';
import { NotificationSchema } from '../notification/notification.schema';
import { SocketModule } from 'src/socketIO/socket.module';
import { CooptEngineSchema } from 'src/coopt-engine/coopt-engine.schema';
import { CooptTreeSchema } from 'src/coopt-tree-user/coopt-tree.schema';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { QualificationModule } from 'src/qualification/qualification.module';
import { NotificationModule } from 'src/notification/notification.module';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),
    SocketModule,
    UserModule,
    QualificationModule,
    NotificationModule,
    MongooseModule.forFeature([
      {
        name: 'cooptation',
        schema: CooptationSchema,
      },
    ]),
    MongooseModule.forFeature([
      { name: 'Notification', schema: NotificationSchema },
    ]),
    MongooseModule.forFeature([
      { name: 'CooptEngine', schema: CooptEngineSchema },
    ]),
    MongooseModule.forFeature([{ name: 'CooptTree', schema: CooptTreeSchema }]),
  ],
  providers: [
    CooptationService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [CooptationController],
  exports: [CooptationService],
})
export class CooptationModule {}
