import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import * as mongoose from 'mongoose'; // ✅ import mongoose

export type NoteFraisDocument = NoteFrais & Document;

@Schema({ timestamps: true })
export class NoteFrais {
  @Prop({ type: Types.ObjectId, ref: 'User', index: true })
  userId: Types.ObjectId;

  @Prop({ index: true })
  month: string;

  @Prop({ index: true })
  status: string;

  @Prop({ index: true })
  type: string;

  @Prop()
  amount: number;

  @Prop({ index: true })
  refacturable: boolean;

  @Prop()
  file: string;

  @Prop({ type: mongoose.Schema.Types.Mixed }) // ✅ fix erreur
  detailsKM: any;

  @Prop()
  description: string;

  @Prop()
  rejectionReason: string;

  @Prop()
  reqDate: string;

  @Prop()
  commentaire: string;

  @Prop({ type: Number })
  complianceScore: number;

  @Prop({ type: mongoose.Schema.Types.Mixed })
  complianceDetails: any;

  @Prop({ default: null })
  fileHash: string;
}

export const NoteFraisSchema = SchemaFactory.createForClass(NoteFrais);

// ✅ Index composés
NoteFraisSchema.index({ userId: 1, month: 1 });
NoteFraisSchema.index({ month: 1, status: 1 });
NoteFraisSchema.index({ userId: 1, month: 1, status: 1 });
NoteFraisSchema.index({ createdAt: -1 });
