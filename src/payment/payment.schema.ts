import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';

export type PaymentDocument = Payment & Document;

@Schema()
export class Payment {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  })
  payer: string;
  @Prop({
    required: true,
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  })
  receiver: string;

  @Prop({
    required: true,
    type: String,
  })
  paymentStatus: string;
  @Prop({
    type: String,
  })
  createdDate: string;
  @Prop({
    type: String,
  })
  description: string;
  @Prop({
    type: String,
    required: true,
  })
  statusDate: string;
  @Prop({
    type: String,
  })
  paymentAmount: string;
  @Prop({
    type: String,
  })
  invoice: string;
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  })
  updatedBy: string;
}

export const PaymentSchema = SchemaFactory.createForClass(Payment);
