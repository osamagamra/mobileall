import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';
import { groupList } from './dtos/Groupemail-dtos';

export type GroupemailDocument = Groupemail & Document;
@Schema()
export class Groupemail {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Users',
    required: true,
  })
  userId: string;

  @Prop({})
  groupList: groupList[];

  @Prop({ default: '' })
  instanceId: string;
}

export const GroupemailSchema = SchemaFactory.createForClass(Groupemail);
