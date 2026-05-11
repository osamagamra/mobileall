import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';
import * as moment from 'moment';
import { User } from 'src/user/user.schema';

export type RecSystemDocument = RecSystem & Document;

@Schema()
export class RecSystem {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  })
  userId: User;

  @Prop({
    type: String,
  })
  type: string;

  @Prop()
  titleOffer: string[];

  @Prop()
  contractType: string[];

  @Prop()
  typeoffer: string[];

  @Prop()
  nbexp: string[];

  @Prop()
  category: string[];
}

export const RecSystemSchema = SchemaFactory.createForClass(RecSystem);
