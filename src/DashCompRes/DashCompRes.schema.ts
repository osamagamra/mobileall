import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import * as moment from 'moment';
import mongoose, { Document } from 'mongoose';
import { Objt } from './DashCompResDTO';

export type DashCompResDocument = DashCompRes & Document;

@Schema()
export class DashCompRes {
  @Prop()
  year: string;
  @Prop()
  type: string;
  @Prop()
  list: Objt[];
}

export const DashCompResSchema = SchemaFactory.createForClass(DashCompRes);
