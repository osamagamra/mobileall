import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';
import { Company } from 'src/company/company.Schema';
import * as moment from 'moment';
import { User } from 'src/user/user.schema';
import { SkillsSubmited } from './dtos/offer-dto';

export type OfferDocument = Offer & Document;

@Schema()
export class Offer {
  @Prop({
    required: true,
    unique: true,
    type: String,
  })
  title: string;

  @Prop({
    required: true,
  })
  description: string;
  @Prop({
    required: true,
    default: '',
  })
  shortDescription: string;

  @Prop({
    required: false,
  })
  image: string;

  @Prop({
    required: true,
  })
  requiredSkills: string[];

  @Prop({
    default: [],
  })
  SkillsSubmited: SkillsSubmited[];

  @Prop({
    default: [],
  })
  postes: string[];
  @Prop({
    default: [],
  })
  secteurs: string[];

  @Prop({
    required: true,
  })
  expYears: string;

  @Prop({
    required: true,
  })
  type: string;

  @Prop({
    required: true,
  })
  contract: string;

  @Prop({
    required: true,
  })
  address: string;

  @Prop({
    required: true,
  })
  startDate: string;

  @Prop({
    required: true,
  })
  duration: string;

  @Prop({
    required: true,
  })
  status: string;

  @Prop({
    required: true,
  })
  category: string;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
  })
  company: Company;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  })
  create_by: User;

  @Prop({
    required: true,
    type: String,
  })
  date: string;

  @Prop({
    type: String,
  })
  primeOffer: string;

  @Prop({
    type: String,
  })
  primeProfile: string;

  @Prop({
    required: true,
    type: String,
  })
  TJM: string;

  @Prop({
    default: '0',
  })
  oneShot: string;

  @Prop({
    default: 1,
  })
  maxAccUser: number;

  @Prop({ default: 0 })
  applynbr: number;

  @Prop({ default: 0 })
  applyAccnbr: number;

  @Prop({
    default: [],
  })
  userList: string[];

  @Prop({
    default: '3',
  })
  possibleShare: string;

  @Prop({
    default: 'internal',
  })
  typeOffer: string;

  @Prop({ type: Boolean, default: true })
  shareName: boolean;

  @Prop({ type: Boolean, default: true })
  shareMail: boolean;

  @Prop({ type: Boolean, default: true })
  shareContact: boolean;
}

export const OfferSchema = SchemaFactory.createForClass(Offer);
