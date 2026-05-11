import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import * as moment from 'moment';
import mongoose, { Document } from 'mongoose';

export type InstanceDocument = Instance & Document;

@Schema()
export class Instance {
  @Prop()
  name: string;
  @Prop()
  desc: string;
  @Prop()
  email: string;
  @Prop()
  phone: string;
  @Prop()
  ability: [];
}
export const InstanceSchema = SchemaFactory.createForClass(Instance);
