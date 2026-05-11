import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document } from 'mongoose';
import { User } from 'src/user/user.schema';

export type KanbanBoardDocument = KanbanBoard & Document;
export type KanbanColumnDocument = KanbanColumn & Document;
export type KanbanCardDocument = KanbanCard & Document;

@Schema({ timestamps: true })
export class KanbanBoard {
  @Prop({ type: String, required: true })
  title: string;

  @Prop({ type: String })
  description?: string;

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true })
  createdBy: User;

  // Optional scope (enable later if you need multi-tenant / organisation)
  @Prop({ type: String })
  organisationId?: string;

  /**
   * Board collaborators (guests / external users).
   * Identified by email, access granted by token.
   */
  @Prop({
    type: [
      {
        email: { type: String, required: true },
        token: { type: String, required: true, index: true },
        status: { type: String, default: 'invited' }, // invited | active
        invitedAt: { type: Date, default: Date.now },
        acceptedAt: { type: Date, default: null },
        invitedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      },
    ],
    default: [],
  })
  members?: {
    email: string;
    token: string;
    status: 'invited' | 'active';
    invitedAt?: Date;
    acceptedAt?: Date | null;
    invitedBy?: User;
  }[];
}

export const KanbanBoardSchema = SchemaFactory.createForClass(KanbanBoard);

@Schema({ _id: false })
export class KanbanLabel {
  @Prop({ type: String, required: true })
  name: string;

  @Prop({ type: String, required: true })
  color: string; // e.g. 'primary', '#ff0000', etc. (frontend decides)
}
export const KanbanLabelSchema = SchemaFactory.createForClass(KanbanLabel);

@Schema({ _id: false })
export class KanbanChecklistItem {
  @Prop({ type: String, required: true })
  text: string;

  @Prop({ type: Boolean, default: false })
  checked: boolean;
}
export const KanbanChecklistItemSchema =
  SchemaFactory.createForClass(KanbanChecklistItem);

@Schema({ _id: true })
export class KanbanChecklist {
  @Prop({ type: String, required: true })
  title: string;

  @Prop({ type: [KanbanChecklistItemSchema], default: [] })
  items: KanbanChecklistItem[];
}
export const KanbanChecklistSchema =
  SchemaFactory.createForClass(KanbanChecklist);

@Schema({ _id: true })
export class KanbanAttachment {
  @Prop({ type: String, required: true })
  filename: string; // returned by your upload API

  @Prop({ type: String })
  originalName?: string;

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'User' })
  uploadedBy?: User;

  @Prop({ type: Date, default: Date.now })
  uploadedAt: Date;
}
export const KanbanAttachmentSchema =
  SchemaFactory.createForClass(KanbanAttachment);

@Schema({ _id: true })
export class KanbanComment {
  // Internal user (optional for guest comments)
  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false })
  userId?: User;

  // Guest actor email (optional)
  @Prop({ type: String })
  userEmail?: string;

  @Prop({ type: String, required: true })
  text: string;

  @Prop({ type: Date, default: Date.now })
  createdAt: Date;
}
export const KanbanCommentSchema = SchemaFactory.createForClass(KanbanComment);

@Schema({ _id: true })
export class KanbanActivity {
  @Prop({ type: String, required: true })
  type: string; // e.g. 'created', 'moved', 'commented', 'updated'

  @Prop({ type: String, required: true })
  message: string;

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'User' })
  userId?: User;

  // Guest actor email (optional)
  @Prop({ type: String })
  actorEmail?: string;

  @Prop({ type: Date, default: Date.now })
  createdAt: Date;

  @Prop({ type: mongoose.Schema.Types.Mixed })
  meta?: any;
}
export const KanbanActivitySchema =
  SchemaFactory.createForClass(KanbanActivity);

@Schema({ timestamps: true })
export class KanbanColumn {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'KanbanBoard',
    required: true,
    index: true,
  })
  boardId: KanbanBoard;

  @Prop({ type: String, required: true })
  title: string;

  // order in the board
  @Prop({ type: Number, required: true, index: true })
  position: number;

  /**
   * Extra (your custom feature):
   * - Each column/list has an email content/template.
   * - When a card moves into this column, frontend can send this content via EmailJS to the card.email (if present).
   */
  @Prop({ type: String, default: '' })
  emailContent: string;

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true })
  createdBy: User;
}

export const KanbanColumnSchema = SchemaFactory.createForClass(KanbanColumn);

@Schema({ timestamps: true })
export class KanbanCard {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'KanbanBoard',
    required: true,
    index: true,
  })
  boardId: KanbanBoard;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'KanbanColumn',
    required: true,
    index: true,
  })
  columnId: KanbanColumn;

  @Prop({ type: String, required: true })
  title: string;

  @Prop({ type: String, default: '' })
  description: string;

  // order in the column
  @Prop({ type: Number, required: true, index: true })
  position: number;

  @Prop({ type: [KanbanLabelSchema], default: [] })
  labels: KanbanLabel[];

  @Prop({ type: Date, default: null })
  startDate?: Date | null;

  @Prop({ type: Date, default: null })
  dueDate?: Date | null;

  @Prop({ type: [KanbanChecklistSchema], default: [] })
  checklists: KanbanChecklist[];

  @Prop({ type: [KanbanAttachmentSchema], default: [] })
  attachments: KanbanAttachment[];

  @Prop({ type: [mongoose.Schema.Types.ObjectId], ref: 'User', default: [] })
  members: User[];

  /**
   * Extra (your custom feature):
   * Optional email that will receive column emailContent when the card changes list.
   */
  @Prop({ type: String, default: '' })
  email: string;

  @Prop({ type: [KanbanCommentSchema], default: [] })
  comments: KanbanComment[];

  @Prop({ type: [KanbanActivitySchema], default: [] })
  activity: KanbanActivity[];

  // Trello-like completed state ("achevée")
  @Prop({ type: Boolean, default: false })
  completed: boolean;

  // Trello-like assignees (by board member email)
  @Prop({ type: [String], default: [] })
  assignedEmails: string[];

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true })
  createdBy: User;
}

export const KanbanCardSchema = SchemaFactory.createForClass(KanbanCard);
