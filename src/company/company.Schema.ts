import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { Astreintes, HNO, emailCompany } from './dtos/company-dtos';

export type CompanyDocument = Company & Document;

@Schema()
export class Company {
  @Prop({
    required: true,
    type: String,
  })
  name: string;

  @Prop()
  branding: string;

  @Prop()
  userId: string[];

  @Prop()
  field: string;

  @Prop()
  nbemployees: string;

  @Prop()
  about: string;

  @Prop()
  location: string;

  @Prop()
  logo: string;

  @Prop()
  signOrTamp: string;

  @Prop()
  pays: string;

  @Prop()
  ville: string;

  @Prop()
  SIRET: string;

  @Prop()
  contactADV: string;

  @Prop()
  code_postal: string;

  @Prop()
  address: string;

  @Prop([{ type: emailCompany }])
  emailList: emailCompany[];

  @Prop({ type: String })
  rcs: string;

  @Prop({ type: String })
  numTVA: string;

  @Prop({ type: String })
  numSIREN: string;

  @Prop({ type: String })
  tva: string;

  @Prop({ type: String })
  condPay: string;

  @Prop({ type: String })
  OfferType: string;

  @Prop({ type: String, default: 'internal' })
  companyType: string;

  @Prop({ type: Boolean, default: true })
  affacturage: boolean;

  @Prop({ type: Boolean, default: true })
  consultantName: boolean;

  @Prop({ type: String })
  caseTicketTJMPercentage: string;

  @Prop({ type: String, default: 'manual' })
  sendInvType: string;

  @Prop({ type: String })
  responsableFActuration: string;

  @Prop({ type: String })
  coefTJM: string;

  @Prop({ type: HNO })
  caseHNO: HNO;

  @Prop({ type: Astreintes })
  caseAstreintes: Astreintes;

  @Prop({ type: String, enum: ['HNO', 'Ticket', 'Astreintes', 'NONE'] })
  caseOption: string;

  @Prop({ type: String, enum: ['forfait', 'pourcentage'] })
  typeHNO: string;

  @Prop({ type: String, enum: ['D', 'H'] })
  typeDHHNO: string;

  @Prop({ type: String, enum: ['D', 'H'] })
  typeDHAstreintes: string;

  @Prop({ type: String, enum: ['forfait', 'pourcentage'] })
  typeAstreintes: string;
}

export const CompanySchema = SchemaFactory.createForClass(Company);
