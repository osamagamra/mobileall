import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';
import * as moment from 'moment';
import { User } from 'src/user/user.schema';

export type EndOfOfferProcessDocument = EndOfOfferProcess & Document;

@Schema()
export class EndOfOfferProcess {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  })
  userId: User;

  @Prop({
    type: String,
  })
  nbdays: string;

  @Prop({
    type: String,
  })
  description: string;

  @Prop({
    type: String,
  })
  descriptionAdmin: string;

  @Prop({
    required: true,
    type: String,
    default: moment().format('MMMM Do, YYYY, hh:mm a'),
  })
  date: string;

  @Prop({
    type: String,
    default: 'pending',
  })
  status: string;
}

export const EndOfOfferProcessSchema =
  SchemaFactory.createForClass(EndOfOfferProcess);
