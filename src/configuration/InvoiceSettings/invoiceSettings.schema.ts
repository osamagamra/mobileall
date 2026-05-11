import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import {
  CurrentCompany,
  purchaseorderList,
} from 'src/configuration/InvoiceSettings/dtos/invoiceSettingsDTO';

export type invoiceSettingsSchemaDocument = InvoiceSettingsSchema & Document;

@Schema()
export class InvoiceSettingsSchema {
  @Prop({
    type: CurrentCompany,
  })
  currentCompany: CurrentCompany;

  @Prop({
    type: String,
  })
  defaultFooter: string;
  @Prop({
    type: String,
  })
  defaultFooterAffacturage: string;
  @Prop({
    type: String,
  })
  relanceTemplate1: string;
  @Prop({
    type: String,
  })
  relanceTemplate2: string;
  @Prop({
    type: String,
  })
  relanceTemplate3: string;
  @Prop({
    type: String,
  })
  defaultMail: string;
  @Prop({
    type: String,
  })
  settingsName: string;

  @Prop({
    type: Boolean,
    default: false,
  })
  enabled: boolean;
  @Prop({
    type: String,
    default: false,
  })
  RCS: string;

  @Prop({})
  purchaseorderListConfig: purchaseorderList;
}

export const invoiceSettingsSchemaSchema = SchemaFactory.createForClass(
  InvoiceSettingsSchema,
);
