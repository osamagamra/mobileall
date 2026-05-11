import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';
import { flow } from 'src/applicationUserFlow/dtos/Applicationuserflow.dto';

export type ApplicationUserflowDocument = ApplicationUserflow & Document;

@Schema()
export class ApplicationUserflow {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  })
  userId: string;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'application',
  })
  applicationId: string;

  @Prop()
  ApplicationuserFlow: flow[];
}

export const ApplicationUserflowSchema =
  SchemaFactory.createForClass(ApplicationUserflow);
