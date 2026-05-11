import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';
import { variableDTO } from './dtos/globalVarDTO';

export type globalVarDocument = globalVar & Document;

@Schema()
export class globalVar {
  @Prop({
    required: true,
    type: String,
  })
  module: string;

   @Prop({
    // required: true,
    type: String,
  })
  instanceId: string;

  @Prop([
    {
      type: variableDTO,
    },
  ])
  variables: variableDTO[];
}

export const globalVarSchema = SchemaFactory.createForClass(globalVar);
