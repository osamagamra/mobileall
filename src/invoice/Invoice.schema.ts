import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import * as moment from 'moment';
import mongoose, { Document } from 'mongoose';
import { Payment } from 'src/payment/payment.schema';
import { User } from 'src/user/user.schema';
import { paymentDTO } from 'src/invoice/InvoiceDto';

export type InvoiceDocument = Invoice & Document;

@Schema()
export class Invoice {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
    required: true,
  })
  receiver: string;

  @Prop({
    required: true,
    type: String,
    default: moment().format('YYYY-MM-DD'),
  })
  dateFact: string;

  @Prop({
    type: String,
    default: '',
  })
  dateofsent: string;

  @Prop({
    type: String,
    default: '',
  })
  dateofvalidation: string;

  @Prop({
    type: String,
    default: '',
  })
  dateoffactor: string;

  @Prop({
    required: false,
    type: String,
    default: '',
  })
  prestation: string;

  @Prop({ type: String, required: true, unique: true })
  numFact: string;

  @Prop({ type: String })
  purchaseorder: string;

  @Prop({ type: String })
  description: string;

  @Prop({ type: String })
  condPay: string;

  @Prop({ type: String, default: 'init' })
  status: string;

  @Prop({ type: String, default: 'notpayed' })
  statuspay: string;

  @Prop({ type: String, default: 'notsent' })
  statussent: string;

  @Prop({ type: String, default: '' })
  defaultFooter: string;

  @Prop({ type: String })
  duedate: string;

  @Prop({ type: String })
  totalamount: string;

  @Prop({ type: String })
  linkedfact: string;

  @Prop({ type: Boolean, default: false })
  affacturage: boolean;

  @Prop({ type: Boolean, default: false })
  factor: boolean;

  @Prop([{ type: paymentDTO }])
  list: paymentDTO[];
}

export const InvoicesSchema = SchemaFactory.createForClass(Invoice);
