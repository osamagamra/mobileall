import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';

export type CompanyInvoiceSchemaDocument = CompanyInvoiceSchema & Document;

@Schema()
export class CompanyInvoiceSchema {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
  })
  client: string;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  })
  intervenant: string;

  @Prop({ type: String })
  invoicefile: string;

  @Prop({ type: String })
  month: string;

  @Prop({ type: String })
  prestationDueDate: string;

  @Prop({ type: String })
  prestation: string;

  @Prop({ type: String })
  dueDate: string;

  @Prop({ type: Boolean })
  allowGenFact: boolean;

  @Prop({ type: String })
  IBAN: string;

  @Prop({ type: String })
  numFact: string;

  @Prop({ type: String })
  nbdays: string;

  @Prop({ type: String })
  totalamountHT: string;
  @Prop({ type: String })
  totalamountTVA: string;
  @Prop({ type: String })
  totalamountTTC: string;

  @Prop({ type: String, default: 'PORTALITE' })
  etablissement: string;

  @Prop({ type: String, default: '' })
  paymentDate: string;

  @Prop({ type: Array, default: [] })
  list: any[];

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
  })
  structure: string;

  @Prop({ type: String })
  type: string;

  @Prop({ type: String })
  status: string;

  @Prop({ type: String })
  amountTTC: string;

  @Prop({ type: String })
  amountTVA: string;

  @Prop({ type: String })
  amountHT: string;

  @Prop({ type: String })
  rejectReason: string;

  @Prop({ type: String })
  paymentDateExpected: string;

  @Prop({ type: String })
  creactionDate: string;
}

export const CompanyInvoiceSchemaSchema =
  SchemaFactory.createForClass(CompanyInvoiceSchema);
