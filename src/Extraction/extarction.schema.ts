import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';

export type ExtarctionDocument = Extarction & Document;

@Schema()
export class Extarction {
  @Prop({
    required: true,
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  })
  user: string;

  @Prop({
    required: true,
  })
  status: string;

  @Prop({
    required: true,
    type: String,
  })
  amount: string;

  @Prop({
    required: true,
    type: String,
  })
  date: string;
}

export const ExtarctionSchema = SchemaFactory.createForClass(Extarction);
