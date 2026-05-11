import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';
import { CreateMyCvtechDTO } from './dtos/MyCvtech-dtos';

export type MyCvtechDocument = MyCvtech & Document;

@Schema()
export class MyCvtech {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  })
  userId: string;
  @Prop({})
  MyCV: CreateMyCvtechDTO[];
}

export const MyCvtechSchema = SchemaFactory.createForClass(MyCvtech);
