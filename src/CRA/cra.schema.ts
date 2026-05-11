import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document, Types } from 'mongoose';
import { activity } from './dtos/craDTO';

// ─── Types de base ────────────────────────────────────────────────────────────

export type craDocument = cra & Document;

// ─── Interface pour cra peuplé (userId résolu en User complet) ────────────────
// Utilisée dans le service après .populate('userId').lean()
export interface PopulatedCra extends Omit<craDocument, 'userId' | 'invoice'> {
  userId: {
    _id: Types.ObjectId;
    profileData: {
      TJM?: string | number;
      firstName?: string;
      lastName?: string;
      email?: string;
      [key: string]: any;
    };
    factTJM?: any;
    jobStatus?: string;
    jobType?: string;
    offer?: any;
    client?: any;
    [key: string]: any;
  };
  invoice?: {
    _id: Types.ObjectId;
    [key: string]: any;
  } | null;
}

// ─── Schéma ───────────────────────────────────────────────────────────────────

@Schema({ timestamps: true })
export class cra {
  @Prop({
    required: true,
    type: String,
  })
  status: string;

  @Prop({
    type: String,
  })
  description: string;

  @Prop({
    type: String,
  })
  requestedDate: string;

  @Prop({
    type: Boolean,
    default: false,
  })
  requested: boolean;

  // ✅ FIX: Types.ObjectId au lieu de string — correspond au type Mongoose réel
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  })
  userId: Types.ObjectId;

  @Prop({
    required: true,
    type: String,
  })
  date: string;

  @Prop([
    {
      type: activity,
      default: [],
    },
  ])
  listOfActivity: activity[];

  @Prop({
    type: String,
    default: '0',
  })
  usedamount: string;

  @Prop({
    type: String,
    default: '0',
  })
  usedperday: string;

  @Prop({
    type: String,
    default: '0',
  })
  addreservesupp: string;

  @Prop({
    type: String,
  })
  signature: string;

  @Prop({
    type: String,
  })
  clientSignature: string;

  @Prop({
    type: String,
  })
  ipAddressClient: string;

  @Prop({
    type: String,
  })
  clientSignatureData: string;

  @Prop({
    type: String,
    default: '',
  })
  clientStatus: string;

  @Prop({
    type: String,
  })
  descriptionCRA: string;

  @Prop({
    type: String,
    default: '',
  })
  craFileUrl: string;

  @Prop({
    type: String,
    default: '0',
  })
  totalTickets: string;

  // ✅ FIX: Types.ObjectId au lieu de string — correspond au type Mongoose réel
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Invoice',
    default: null,
  })
  invoice: Types.ObjectId;

  @Prop({
    type: Number,
    default: 0,
  })
  numberOfRelance: number;
}

export const craSchema = SchemaFactory.createForClass(cra);

// ─── Index pour les performances ──────────────────────────────────────────────
// ✅ OPT: Index sur les champs les plus fréquemment utilisés en filtre/tri
craSchema.index({ userId: 1, date: 1 });          // findCRAByUserId, findCRAByUserAndMonthList
craSchema.index({ date: 1, status: 1 });           // findAllCRAByMonth, updatecrastatus
craSchema.index({ userId: 1, status: 1 });         // findUsersCRAs, findNotRequestedCRA
craSchema.index({ requested: 1 });                 // findNotRequestedCRA
craSchema.index({ createdAt: -1 });                // tri chronologique inverse
