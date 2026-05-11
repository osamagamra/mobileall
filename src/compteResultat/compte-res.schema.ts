import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { CoutDTO } from './dtos/compte-res-dto';

export type CompteResDocument = CompteRes & Document;

@Schema()
export class CompteRes {
  @Prop({
    required: true,
    type: String,
  })
  matricule: string;

  @Prop({
    required: true,
  })
  username: string;

  @Prop({
    required: true,
  })
  month: string;

  @Prop({
    required: true,
    type: CoutDTO,
  })
  cout: CoutDTO;

  @Prop()
  nbjFact: string;
  @Prop()
  tjmFact: string;
  @Prop()
  tjmFactLabel: string;
  @Prop()
  totalFact: string;
  @Prop()
  provisionUtil: string;
  @Prop()
  provisionEpargn: string;
  @Prop()
  fraisGestion: string;
  @Prop()
  fraispro: string;
  @Prop()
  enveloppeSalariale: string;
  @Prop()
  salaireBrut: string;
  @Prop()
  provisionReserveFinBrut: string;
  @Prop()
  chargeSocialFiscIndirectes: string;
  @Prop()
  salaireNet: string;

  @Prop()
  SoldeCA: string;

  @Prop({ default: '' })
  SoldeCALabel: string;

  @Prop()
  fraisProRembourse: string;
  @Prop()
  totalVerseAvantImpot: string;
  @Prop()
  tauxImpotSurRevenue: string;
  @Prop()
  totalVerseNetImpot: string;
  @Prop()
  chargessup: string;
  @Prop()
  chargessuplabel: string;
  @Prop()
  HNO: string;
  @Prop()
  cooptation: string;
  @Prop()
  Astreinte: string;
  @Prop()
  reservesup: string;
  @Prop()
  reservesuplabel: string;
  @Prop()
  DECumulChiffreAffaire: string;
  @Prop()
  DECumulRemunerationBrut: string;
  @Prop()
  DECumulRenumerationNetImpot: string;
  @Prop()
  DESoldeCA: string;
  @Prop()
  DEprovisionEpargn: string;
  @Prop()
  DEIDFC: string;
  @Prop()
  DESoldeDispUtil: string;
  @Prop()
  DESoldeCAOld: string;
  @Prop()
  soldeDispoUtil: string;
  @Prop()
  DESoldeDispUtilTJM: string;
  @Prop()
  soldeDispoUtilJR: string;
  @Prop()
  IDFC: string;
}

export const CompteResSchema = SchemaFactory.createForClass(CompteRes);
