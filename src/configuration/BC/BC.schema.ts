import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';

export type BCSchemaDocument = BCSchema & Document;

@Schema()
export class BCSchema {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
  })
  entreprise: string;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  })
  consultant: string;

  @Prop({ type: String })
  bcfile: string;

  @Prop({ type: String })
  numBC: string;

  @Prop({ type: String })
  startdate: string;

  @Prop({ type: String })
  enddate: string;

  @Prop({ type: String })
  status: string;

  @Prop({ type: Boolean, default: false })
  reconduction: boolean;

  @Prop({ type: String, default: '0' })
  daysInWorking: string;
  @Prop({ type: String, default: '0' })
  nbworkingDays: string;
}

export const BCSchemaSchema = SchemaFactory.createForClass(BCSchema);
