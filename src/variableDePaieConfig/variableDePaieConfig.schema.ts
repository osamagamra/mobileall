import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import * as moment from 'moment';
import mongoose, { Document } from 'mongoose';
import { User } from 'src/user/user.schema';
import { OBJ } from './variableDePaieConfigDTO';

export type variableDePaieConfigDocument = variableDePaieConfig & Document;

@Schema()
export class variableDePaieConfig {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  })
  user: User;

  @Prop({
    required: true,
    type: String,
    default: moment().format('MMMM Do, YYYY, hh:mm a'),
  })
  date: string;

  @Prop()
  fraisGestion: OBJ;
  @Prop({ default: { value: true, exportable: true } })
  wawashi: OBJ;
  @Prop()
  tauxCharge: OBJ;
  @Prop()
  indemniteRepas: OBJ;
  @Prop()
  grandDeplacement: OBJ;
  @Prop()
  passNavigo: OBJ;
  @Prop()
  mutuelle: OBJ;
  @Prop()
  salairefixe: OBJ;
  @Prop()
  indemniteteletravail: OBJ;
}

export const variableDePaieConfigSchema =
  SchemaFactory.createForClass(variableDePaieConfig);
