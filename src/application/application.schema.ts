import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import * as moment from 'moment';
import mongoose, { Document } from 'mongoose';
import { Offer } from 'src/offer/offer.schema';
import { User } from 'src/user/user.schema';
import { skills } from 'src/application/applicationDto';

export type ApplicationDocument = Application & Document;

@Schema()
export class Application {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  })
  user: User;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Offer',
  })
  offer: Offer;

  @Prop({
    required: true,
    type: String,
    default: moment().format('MMMM Do, YYYY, hh:mm a'),
  })
  date: string;

  @Prop()
  status: string;

  @Prop({ default: '' })
  currentTask: string;

  @Prop({ default: '' })
  cv: string;

  @Prop({ default: [] })
  memberSkills: skills[];

  @Prop({
    default: 'internal',
  })
  type: string;

  @Prop({
    default: '',
  })
  company: string;

  @Prop({
    default: '',
  })
  cooptId: string;

  @Prop({
    default: '',
  })
  TJM: string;

  @Prop({
    default: '',
  })
  rejectionReason: string;

  @Prop()
  trustrate: string;
}

export const ApplicationSchema = SchemaFactory.createForClass(Application);
