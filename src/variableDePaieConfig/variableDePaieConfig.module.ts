import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { variableDePaieConfigController } from './variableDePaieConfig.controller';
import { variableDePaieConfigSchema } from './variableDePaieConfig.schema';
import { variableDePaieConfigService } from './variableDePaieConfig.service';
import { UserModule } from '../user/user.module';
import { NotificationSchema } from '../notification/notification.schema';
import { VariableDePaieSchema } from '../variableDePaie/variableDePaie.schema';
import { SocketModule } from 'src/socketIO/socket.module';
import { CacheModule } from '@nestjs/cache-manager';
import { CustomCacheInterceptor } from 'src/common/interceptors/custom-cache.interceptor';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { NotificationModule } from 'src/notification/notification.module';

@Module({
  imports: [
    CacheModule.register({ ttl: 60000, max: 200 }),

    SocketModule,
    UserModule,
    NotificationModule,
    MongooseModule.forFeature([
      { name: 'variableDePaieConfig', schema: variableDePaieConfigSchema },
      { name: 'Notification', schema: NotificationSchema },
      { name: 'VariableDePaie', schema: VariableDePaieSchema },
    ]),
  ],
  providers: [
    variableDePaieConfigService,
    {
      provide: APP_INTERCEPTOR,
      useClass: CustomCacheInterceptor,
    },
  ],
  controllers: [variableDePaieConfigController],
  exports: [variableDePaieConfigService],
})
export class variableDePaieConfigModule {}
