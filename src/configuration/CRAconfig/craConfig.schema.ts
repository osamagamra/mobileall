import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';
import { field, valuewithcolor } from './dtos/craConfigDTO';

export type craConfigDocument = craConfig & Document;

@Schema()
export class craConfig {
  @Prop({
    required: true,
    type: String,
  })
  parcodecategorie: string;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    unique: true,
  })
  userId: string;

  @Prop({
    type: String,
  })
  client: string;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
  })
  clientCompanyRef: string;

  @Prop({
    required: true,
    type: String,
  })
  parcodeactivity: string;

  @Prop([
    {
      type: field,
    },
  ])
  extendedProps: field[];

  @Prop([
    {
      type: valuewithcolor,
    },
  ])
  categorywithcolors: valuewithcolor[];
}

export const craConfigSchema = SchemaFactory.createForClass(craConfig);
