import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';
import { Educations, Experiences } from './dtos/cvtech-dtos';

export type CvtechDocument = Cvtech & Document;

@Schema()
export class Cvtech {
  @Prop({})
  first_name: string;
  @Prop({})
  profile_image: string;

  @Prop({ default: '0' })
  TJM: string;
  @Prop({})
  experiences_duration: string;

  @Prop({})
  last_name: string;

  @Prop({})
  email: string;

  @Prop({
    type: String,
  })
  phone: string;
  @Prop({
    type: String,
  })
  summary: string;

  @Prop([
    {
      type: Experiences,
    },
  ])
  experiences: Experiences[];
  @Prop([
    {
      type: Educations,
    },
  ])
  educations: Educations[];
  @Prop([
    {
      type: Array,
    },
  ])
  skills: string[];
  @Prop([
    {
      type: Array,
    },
  ])
  courses: string[];
  @Prop({
    type: Array,
  })
  languages: any[];
  @Prop([
    {
      type: Array,
    },
  ])
  tasks: string[];
  @Prop([
    {
      type: Array,
    },
  ])
  compMetier: string[];
  @Prop([
    {
      type: Array,
    },
  ])
  certifications: string[];

  @Prop([
    {
      type: Array,
    },
  ])
  skillsHaTag: string[];

  @Prop({ default: 'INIT' })
  status: string;

  @Prop({ required: true })
  cvname: string;

  @Prop({ type: String, default: 'internal' })
  type: string;

  @Prop({ type: String, default: '' })
  post: string;

  @Prop({ type: String, default: '' })
  categorie: string;

  @Prop({ type: String, default: '0' })
  rate: string;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  })
  userId: string;

  @Prop()
  qualificateur: string;

  @Prop()
  qualification: string;
}

export const CvtechSchema = SchemaFactory.createForClass(Cvtech);
