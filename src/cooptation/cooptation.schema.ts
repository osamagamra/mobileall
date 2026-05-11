import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import * as moment from 'moment';
import mongoose, { Document } from 'mongoose';
import { Cvtech } from 'src/CvTech/cvtech.schema';
import { Offer } from 'src/offer/offer.schema';
import { User } from 'src/user/user.schema';
import { skills } from './CooptationDto';

export type CooptationDocument = Cooptation & Document;

@Schema()
export class Cooptation {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  })
  member: User;
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  })
  qualificatorId: User;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  })
  candidat: User;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Offer',
    default: '',
  })
  offer: Offer;

  @Prop({ default: '' })
  currentTask: string;

  @Prop({
    required: true,
    type: String,
    default: moment().format('MMMM Do, YYYY, hh:mm a'),
  })
  date: string;

  @Prop()
  cv: string;

  @Prop({ default: '' })
  description: string;

  @Prop({ default: '' })
  candidatEmail: string;

  @Prop()
  type: string;

  @Prop({ default: 'send' })
  status: string;

  @Prop()
  trustrate: string;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Cvtech',
  })
  cvtech: Cvtech;

  @Prop()
  currentMemberScore: string;

  @Prop()
  primeProfile: string;

  @Prop()
  primeOffer: string;

  @Prop()
  apportAmount: string;

  @Prop({ default: [] })
  submitedSkills: skills[];
  @Prop({ default: [] })
  memberSkills: skills[];
}

export const CooptationSchema = SchemaFactory.createForClass(Cooptation);
