import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';

export type NotificationDocument = NotificationEntity & Document;

/**
 * Nouveau schema plat : 1 document MongoDB par notification.
 *
 * Avantages vs ancien schema { userId, list: [] } :
 *  - Pas de tableau qui grossit à l'infini (évite le freeze frontend)
 *  - Index MongoDB efficaces sur userId + isOpened + createdAt
 *  - TTL natif : suppression automatique 30 jours après lecture
 *  - $skip/$limit réels pour la pagination
 *  - Suppression individuelle propre
 */
@Schema({ timestamps: true })
export class NotificationEntity {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  })
  userId: mongoose.Types.ObjectId;

  @Prop({ type: String, required: true, index: true })
  type: string;

  @Prop({ type: String, default: '' })
  title: string;

  @Prop({ type: String, default: '' })
  subtitle: string;

  @Prop({ type: String, default: '' })
  link: string;

  @Prop({ type: String, default: '' })
  avatarIcon: string;

  @Prop({ type: String, default: '' })
  avatarContent: string;

  @Prop({ type: String, default: '' })
  color: string;

  @Prop({ type: String, default: '' })
  img: string;

  @Prop({ type: Boolean, default: false, index: true })
  isOpened: boolean;

  /** Rempli quand isOpened passe à true — TTL index déclenche la suppression 30j après */
  @Prop({ type: Date, default: null })
  readAt: Date | null;
}

export const NotificationSchema = SchemaFactory.createForClass(NotificationEntity);

// ── Index composé pour les requêtes courantes ─────────────────────────────────
NotificationSchema.index({ userId: 1, createdAt: -1 });
NotificationSchema.index({ userId: 1, isOpened: 1, createdAt: -1 });

// ── TTL : supprime automatiquement 30 jours après la lecture ──────────────────
NotificationSchema.index(
  { readAt: 1 },
  { expireAfterSeconds: 30 * 24 * 60 * 60, partialFilterExpression: { readAt: { $type: 'date' } } },
);

// ── Rétrocompatibilité : ancien token 'Notification' utilisé dans @InjectModel ─
export { NotificationEntity as notification };
export type notificationDocument = NotificationDocument;
