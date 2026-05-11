import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';
import { Offer } from 'src/offer/offer.schema';
import { User } from 'src/user/user.schema';

export type CooptEngineDocument = CooptEngine & Document;

@Schema()
export class CooptEngine {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  })
  userId: User;
  @Prop({
    type: Boolean,
    default: false,
  })
  isRoot: boolean;
  @Prop({
    type: Boolean,
    default: false,
  })
  oneShotCheck: boolean;

  @Prop()
  type: string;

  @Prop({ default: 'NONE' })
  month: string;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  })
  parentId: User;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Offer',
  })
  offerId: Offer;

  @Prop([
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  ])
  listOfChildId: User[];
}

export const CooptEngineSchema = SchemaFactory.createForClass(CooptEngine);
