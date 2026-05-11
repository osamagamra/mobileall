import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import * as moment from 'moment';
import mongoose, { Document } from 'mongoose';
import { ListMargeCompany, listOfMargesUsers } from './DashDTO';

export type DashDocument = Dash & Document;

@Schema()
export class Dash {
  @Prop()
  month: string;
  @Prop()
  type: string;
  @Prop()
  Total: string;
  @Prop()
  TotalMargeBrut: string;
  @Prop()
  ListMargeCompany: ListMargeCompany[];
  @Prop()
  listOfMargesUsers: listOfMargesUsers[];
}

export const DashSchema = SchemaFactory.createForClass(Dash);
