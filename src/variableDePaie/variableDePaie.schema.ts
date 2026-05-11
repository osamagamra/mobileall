import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import * as moment from 'moment';
import mongoose, { Document } from 'mongoose';
import { User } from 'src/user/user.schema';
import { OBJ } from './variableDePaieDTO';

export type VariableDePaieDocument = VariableDePaie & Document;

@Schema()
export class VariableDePaie {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  })
  user: string;

  @Prop({
    required: true,
    type: String,
    default: moment().format('YYYY-MM'),
  })
  date: string;

  @Prop({
    required: true,
    type: String,
    default: moment().format('MMMM Do, YYYY, h:mma'),
  })
  updatedate: string;

  @Prop({
    type: String,
    default: '',
  })
  validatedate: string;

  @Prop()
  TJM: OBJ;
  @Prop()
  wawashi: OBJ;
  @Prop()
  NBFact: OBJ;
  @Prop()
  NBTra: OBJ;
  @Prop()
  CA: OBJ;
  @Prop()
  utilResDays: OBJ;
  @Prop()
  utilRes: OBJ;
  @Prop()
  fraisGestion: OBJ;
  @Prop()
  tauxCharge: OBJ;
  @Prop()
  indemniteRepas: OBJ;
  @Prop()
  totalindemniteRepas: OBJ;
  @Prop()
  grandDeplacement: OBJ;
  @Prop()
  NbdaysgrandDeplacement: OBJ;
  @Prop()
  passNavigo: OBJ;
  @Prop()
  indemnitesKilometriques: OBJ;
  @Prop()
  ticketscadeaux: OBJ;
  @Prop()
  fraissurjustificatifs: OBJ;
  //*** */
  @Prop()
  mutuelle: OBJ;
  @Prop()
  totaldesFrais: OBJ;
  @Prop()
  Reservesuplementaire: OBJ;
  @Prop()
  SB: OBJ;
  @Prop()
  congessanssoldes: OBJ;
  @Prop()
  congespayes: OBJ;
  @Prop()
  commentaires: OBJ;
  @Prop()
  HNO: OBJ;
  @Prop()
  status: string;

  @Prop()
  sendpaymentdate: string;
  @Prop({ default: 'notSent' })
  sendpaymentstatus: string;
  @Prop()
  indemniteteletravail: OBJ;
  @Prop()
  cooptation: OBJ;
}

export const VariableDePaieSchema =
  SchemaFactory.createForClass(VariableDePaie);
