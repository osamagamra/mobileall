import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';
import { CreatefeedBackDTO } from './dtos/feedBack-dtos';
import * as moment from 'moment';

export type feedBackDocument = feedBack & Document;

@Schema()
export class feedBack {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  })
  userId: string;
  @Prop({ type: String })
  feedback: string;

  @Prop({ type: String })
  file: string;

  @Prop({ type: String })
  response: string;

  @Prop({
    type: String,
    default: moment().format('MMMM Do, YYYY, hh:mm a'),
  })
  date: string;
}

export const feedBackSchema = SchemaFactory.createForClass(feedBack);
