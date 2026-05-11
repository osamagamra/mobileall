import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import * as moment from 'moment';
import mongoose, { Document } from 'mongoose';
import { User } from 'src/user/user.schema';

export type QualificationsDocument = Qualifications & Document;

export type obj = {
  skill: string;
  rate: string;
};

@Schema()
export class Qualifications {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false,
  })
  userId: User;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  })
  qualificatorId: User;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'cooptation',
  })
  cooptationId: User;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'application',
  })
  applicationId: User;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Cvtech',
  })
  cvId: any;

  @Prop({ type: Array })
  qualificationResult: obj[];

  @Prop({
    required: true,
    type: String,
    default: moment().format('MMMM Do, YYYY, hh:mm a'),
  })
  date: string;

  @Prop({
    required: true,
    type: String,
    default: moment().format('MMMM Do, YYYY, hh:mm a'),
  })
  dateQualif: string;

  @Prop({
    type: String,
    default: 'en attendant de qualification',
  })
  status: string;

  @Prop({
    type: String,
  })
  rate: string;

  @Prop({
    type: String,
    default: '',
  })
  note: string;
}

export const Qualificationschema = SchemaFactory.createForClass(Qualifications);
