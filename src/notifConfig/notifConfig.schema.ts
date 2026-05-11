import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import * as moment from 'moment';
import mongoose, { Document } from 'mongoose';
import { User } from 'src/user/user.schema';

export type notifConfigDocument = notifConfig & Document;

@Schema()
export class notifConfig {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  })
  user: string;

  @Prop()
  listNotificationModule: string[];

  @Prop()
  listEmailModule: string[];
}

export const notifConfigSchema = SchemaFactory.createForClass(notifConfig);
