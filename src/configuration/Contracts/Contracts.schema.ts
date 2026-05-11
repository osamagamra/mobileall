import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';

export type ContractsSchemaDocument = ContractsSchema & Document;

@Schema()
export class ContractsSchema {
  @Prop({ type: String })
  SIREN: string;
  @Prop({ type: String })
  datePayFact: string;
  @Prop({ type: String })
  date: string;
  @Prop({ type: String })
  modalitePrestation: string;
  @Prop({ type: String })
  coorespondClient: string;
  @Prop({ type: String })
  coorespondPrestataire: string;
  @Prop({ type: String })
  intervPrestataire: string;
  @Prop({ type: String })
  lieuExecPrestation: string;
  @Prop({ type: String })
  missionStartDate: string;
  @Prop({ type: String })
  missionEndDate: string;

  @Prop({ type: String })
  delaiModalReglement: string;
  @Prop({ type: String })
  nameCandidat: string;
  @Prop({ type: String })
  candidatAdress: string;
  @Prop({ type: String })
  candidatSecuriteSocial: string;
  @Prop({ type: String })
  candidatNationalite: string;
  @Prop({ type: String })
  candidatBirthAdress: string;
  @Prop({ type: String })
  candidatNumCarteSejour: string;
  @Prop({ type: String })
  candidatCarteSejourEndDate: string;
  @Prop({ type: String })
  salaryLevelEngagement: string;
  @Prop({ type: String })
  periodeEssai: string;
  @Prop({ type: String })
  annualBrute: string;
  @Prop({ type: String })
  fraisGestion: string;
  @Prop({ type: String })
  model: string;
  @Prop({ type: String })
  file: string;
  @Prop({ type: String })
  gender: string;
  @Prop({ type: String })
  identity: string;
  @Prop({ type: String })
  numContract: string;

  @Prop({ type: String })
  TJM: string;
  @Prop({ type: String })
  gerant: string;
  @Prop({ type: String })
  poste: string;
  @Prop({ type: String })
  address: string;
  @Prop({ type: String })
  company: string;
  @Prop({ type: String })
  statusJuridique: string;
  @Prop({ type: String })
  companyRCS: string;
  @Prop({ type: String })
  presentedBy: string;
  @Prop({ type: String })
  region: string;
  @Prop({ type: String })
  nameOfPresentedBy: string;
  @Prop({ type: String })
  posteOfPresentedBy: string;
  @Prop({ type: String })
  prospectCompany: string;
  @Prop({ type: String })
  targetCompany: string;
  @Prop({ type: String })
  consultant: string;
  @Prop({ type: String })
  versementAmount: string;
  @Prop({ type: String })
  commisionPayDate: string;
  @Prop({ type: String })
  conditionStartDate: string;
}

export const ContractsSchemaSchema =
  SchemaFactory.createForClass(ContractsSchema);
