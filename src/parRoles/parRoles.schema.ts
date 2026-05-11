import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';
import { Ability } from '../ability/ability.schema';

export type parRolesDocument = ParRoles & Document;

@Schema()
export class ParRoles {
  @Prop({
    required: true,
    type: String,
  })
  name: string;

  @Prop({
    required: true,
    type: String,
  })
  roleNameLabel: string;

  @Prop({
    required: true,
    type: Boolean,
    default: true,
  })
  status: string;

  @Prop({
    type: Boolean,
    default: false,
  })
  extanded: boolean;

  @Prop({
    required: true,
    type: String,
    default: 'internal',
  })
  type: string;

  @Prop([
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ability',
      required: true,
    },
  ])
  ability: Ability[];
}

export const ParRolesSchema = SchemaFactory.createForClass(ParRoles);
