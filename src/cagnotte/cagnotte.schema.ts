import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';
import { User } from 'src/user/user.schema';
import { Cagnotte as Cagnotteobj, Prime } from './dtos/cagnotte.DTO';

export type CagnotteDocument = Cagnotte & Document;

@Schema()
export class Cagnotte {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  })
  userId: User;

  @Prop({
    type: String,
  })
  month: string;

  @Prop({
    type: String,
  })
  remaining: string;

  @Prop({
    type: String,
  })
  totalThisMonth: string;

  @Prop({
    type: String,
    default: '0',
  })
  extracted: string;

  @Prop({
    type: String,
  })
  paymentStatus: string;

  @Prop([
    {
      type: Cagnotteobj,
    },
  ])
  list: Cagnotteobj[];

  @Prop([
    {
      type: Prime,
    },
  ])
  primeList: Prime[];
}

export const CagnotteSchema = SchemaFactory.createForClass(Cagnotte);
CagnotteSchema.index({ userId: 1, month: 1 });
CagnotteSchema.index({ month: 1 });
