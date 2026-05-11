import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';
import { chat as chatDTO } from './dtos/chatsDTO';

export type chatDocument = chatClass & Document;

@Schema()
export class chatClass {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  })
  userId: string;
  @Prop([
    {
      type: chatDTO,
    },
  ])
  chats: chatDTO[];
}

export const chatSchema = SchemaFactory.createForClass(chatClass);
