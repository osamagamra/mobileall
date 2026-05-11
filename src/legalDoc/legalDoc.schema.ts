import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose from 'mongoose';

export type legalDocDocument = legalDoc & Document;

@Schema()
export class legalDoc {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  })
  user: string;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
    default: null,
  })
  company: string;

  @Prop()
  date: string;
  @Prop()
  dateofValidity: string;
  @Prop()
  file: string;
  @Prop()
  documentType: string;
  @Prop()
  status: string;
}

export const legalDocSchema = SchemaFactory.createForClass(legalDoc);
