import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';
import { Details } from './dtos/BaremeKM-dto';

export type BaremeKMDocument = BaremeKM & Document;

@Schema()
export class BaremeKM {
  @Prop({
    required: true,
    type: String,
  })
  title: string;

  @Prop()
  status: boolean;

   @Prop({
    // required: true,
    type: String,
  })
  instanceId: string;

  @Prop()
  details: Details[];
}

export const BaremeKMSchema = SchemaFactory.createForClass(BaremeKM);
