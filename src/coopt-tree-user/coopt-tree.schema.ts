import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';
import { Offer } from 'src/offer/offer.schema';
import { User } from 'src/user/user.schema';

export type CooptTreeDocument = CooptTree & Document;

@Schema()
export class CooptTree {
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

  @Prop()
  type: string;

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
  listOfChildIdProfile: User[];

  @Prop([
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  ])
  listOfChildIdOffer: User[];
}

export const CooptTreeSchema = SchemaFactory.createForClass(CooptTree);
