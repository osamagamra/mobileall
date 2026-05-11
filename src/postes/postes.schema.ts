import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';
import { postesComments } from 'src/PosteComments/postesComments.schema';
import { User } from 'src/user/user.schema';

export type postesDocument = postes & Document;

@Schema()
export class postes {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  })
  userId: User;

  @Prop({
    type: String,
  })
  imgUrl: string;

  @Prop({
    type: String,
  })
  title: string;

  @Prop({
    type: String,
  })
  desc: string;

  @Prop({
    type: Boolean,
  })
  status: boolean;

  @Prop({
    type: Array,
  })
  tags: string[];

  @Prop([
    {
      type: Array,
    },
  ])
  favorite: string[];

  @Prop([
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'postesComments',
    },
  ])
  comments: postesComments[];
}

export const postesSchema = SchemaFactory.createForClass(postes);
