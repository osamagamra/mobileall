import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { NotificationSchema } from 'src/notification/notification.schema';
import { SocketModule } from 'src/socketIO/socket.module';
import { NotificationService } from 'src/notification/notification.service';
import { NotificationController } from 'src/notification/notification.controller';
import { notifConfigModule } from 'src/notifConfig/notifConfigmodule';

@Module({
  imports: [
    SocketModule,
    notifConfigModule,
    MongooseModule.forFeature([
      {
        name: 'Notification',
        schema: NotificationSchema,
      },
    ]),
  ],
  providers: [NotificationService],
  controllers: [NotificationController],
  exports: [NotificationService],
})
export class NotificationModule {}
