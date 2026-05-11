import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';
import { Role } from 'src/auth/enums/role.enum';
import { userprofileData, userability, views } from './dtos/create-user-dto';

export type UserDocument = User & Document;

@Schema()
export class User {
  @Prop({ type: Object })
  profileData: userprofileData;

  @Prop()
  password: string;

  @Prop([
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  ])
  linkedUsers: User[];

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  })
  qualificatorId: string;

  @Prop({ default: [] })
  skills: string[];
  @Prop({ default: false })
  isQualificator: boolean;

  @Prop({ default: [] })
  postes: string[];
  @Prop({ default: [] })
  secteurs: string[];
  @Prop({ default: [] })
  mobilites: string[];
  @Prop({ default: [] })
  mainSkills: string[];

  @Prop()
  ability: userability[];

  @Prop({ default: 'active' })
  status: string;

  @Prop({ default: true })
  useTJM: boolean;

  @Prop({ default: '0' })
  purchasingTJM: string;

  @Prop({ default: [] })
  ListViews: views[];

  @Prop({ default: '0' })
  factTJM: string;

  @Prop({ default: 'OpenToWork' })
  availability: string;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
  })
  client: string;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Offer',
    default: null,
  })
  offer: string;

  @Prop({ default: 'internal', enum: ['internal', 'external'] })
  type: string;

  @Prop({ default: 'manual', enum: ['manual', 'portal'] })
  factType: string;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  })
  admin: string;

  @Prop({ default: '' })
  company: string;

  @Prop({ default: false })
  firstLogin: boolean;

  @Prop({ default: true })
  changePass: boolean;

  @Prop({ default: false })
  isOnline: boolean;

  @Prop({ default: true })
  showAdvantages: boolean;

  @Prop({ default: false })
  previousCRA: boolean;

  @Prop({ default: true })
  useHrFlow: boolean;

  @Prop({ default: 3 })
  useHrFlowQuota: number;

  @Prop({ type: String })
  isOnlineTime: string;

  @Prop({ type: String, default: 'classic' })
  jobType: string;

  @Prop({ type: String, default: 'portage' })
  jobStatus: string;

  @Prop({ type: String, default: '' })
  dateOfEnd: string;
  @Prop({ type: String, default: '' })
  dateOfStart: string;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
    default: null,
  })
  structure: string;

  @Prop({
    // required: true,
    type: String,
  })
  instanceId: string;

  @Prop({ type: String, default: '' })
  score: string;

  @Prop({ type: String, default: '' })
  genre: string;

  @Prop({ type: String, default: '' })
  dateOfbirth: string;
  @Prop({ type: String, default: '' })
  finalClient: string;
  @Prop({ type: String, default: '' })
  operationnelContact: string;
  @Prop({ type: String, default: '' })
  nameOperationnelContact: string;

  @Prop({ type: [String], default: [] })
  onboardingSteps: string[];

  @Prop({ type: Number, default: 0 })
  onboardingPct: number;

  @Prop({ type: Object, default: {} })
  details: any;
}

export const UserSchema = SchemaFactory.createForClass(User);
