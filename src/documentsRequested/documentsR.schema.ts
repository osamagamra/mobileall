import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';
import { CreatedocumentsRDTO } from './dtos/documentsR-dtos';
import * as moment from 'moment';

export type documentsRDocument = documentsR & Document;

@Schema()
export class documentsR {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  })
  userId: string;
  @Prop({ type: String })
  request: string;
  @Prop({ type: String })
  response: string;

  @Prop({ type: String })
  requestType: string;

  @Prop({ type: String })
  file: string;
  @Prop({ type: Boolean, default: false })
  isOpened: boolean;

  @Prop({
    type: String,
    default: moment().format('MMMM Do, YYYY, hh:mm a'),
  })
  date: string;
}

export const documentsRSchema = SchemaFactory.createForClass(documentsR);
