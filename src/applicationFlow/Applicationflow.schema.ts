import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';
import { ApplicationflowData } from 'src/applicationFlow/dtos/Applicationflow.dto';

export type ApplicationFlowDocument = ApplicationFlow & Document;

@Schema()
export class ApplicationFlow {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
  })
  companyId: string;

  @Prop([
    {
      required: true,
      type: ApplicationflowData,
    },
  ])
  flow: ApplicationflowData[];
}

export const ApplicationFlowSchema =
  SchemaFactory.createForClass(ApplicationFlow);
