import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as crypto from 'crypto';
import { SocketGateway } from 'src/socketIO/socket.gateway';
import {
  KanbanBoardDocument,
  KanbanCardDocument,
  KanbanColumnDocument,
} from './kanban.schema';
import {
  AddAttachmentsDTO,
  AddCommentDTO,
  CreateBoardDTO,
  CreateCardDTO,
  CreateColumnDTO,
  MoveCardDTO,
  ShareBoardDTO,
  UpdateBoardDTO,
  UpdateCardDTO,
  UpdateColumnDTO,
} from './dtos/kanbanDTO';

@Injectable()
export class KanbanService {
  private readonly USER_SELECT =
    'profileData.header.username profileData.header.avatar profileData.userAbout.email';

  constructor(
    @InjectModel('KanbanBoard')
    private readonly BoardModel: Model<KanbanBoardDocument>,
    @InjectModel('KanbanColumn')
    private readonly ColumnModel: Model<KanbanColumnDocument>,
    @InjectModel('KanbanCard')
    private readonly CardModel: Model<KanbanCardDocument>,
    private readonly socket: SocketGateway,
  ) {}

  private normalizeEmails(emails: string[] = []): string[] {
    const out: string[] = [];
    const seen = new Set<string>();
    for (const raw of emails || []) {
      const e = String(raw || '').trim().toLowerCase();
      if (!e) continue;
      // basic check
      if (!e.includes('@') || e.startsWith('@') || e.endsWith('@')) continue;
      if (seen.has(e)) continue;
      seen.add(e);
      out.push(e);
    }
    return out;
  }

  private newInviteToken(): string {
    return crypto.randomBytes(24).toString('hex');
  }

  private populateCardQuery(q: any) {
    return q
      .populate({ path: 'createdBy', select: this.USER_SELECT })
      .populate({ path: 'members', select: this.USER_SELECT })
      .populate({ path: 'comments.userId', select: this.USER_SELECT })
      .populate({ path: 'attachments.uploadedBy', select: this.USER_SELECT })
      .populate({ path: 'activity.userId', select: this.USER_SELECT });
  }

  private async findPopulatedCard(cardId: string) {
    return this.populateCardQuery(this.CardModel.findById(cardId)).lean();
  }

  // ---------- Boards ----------
  async listBoards(organisationId?: string) {
    const filter: any = {};
    if (organisationId) filter.organisationId = organisationId;
    const boards = await this.BoardModel.find(filter).sort({ createdAt: -1 });
    return boards;
  }

  async listMembers(boardId: string) {
    const board = await this.BoardModel.findById(boardId).lean();
    if (!board)
      throw new HttpException('Board not found', HttpStatus.NOT_FOUND);
    return { boardId, members: board.members || [] };
  }

  async shareBoard(boardId: string, dto: ShareBoardDTO) {
    const board = await this.BoardModel.findById(boardId);
    if (!board)
      throw new HttpException('Board not found', HttpStatus.NOT_FOUND);

    const emails = this.normalizeEmails(dto?.emails || []);
    if (!emails.length)
      throw new HttpException('No valid emails', HttpStatus.BAD_REQUEST);

    const existing = Array.isArray((board as any).members) ? (board as any).members : [];

    const added: any[] = [];
    for (const email of emails) {
      const found = existing.find((m: any) => String(m?.email || '').toLowerCase() === email);
      if (found) {
        // keep token; refresh invite time if still invited
        if (found.status !== 'active') {
          found.status = 'invited';
          found.invitedAt = new Date();
          found.acceptedAt = null;
        }
        continue;
      }

      const token = this.newInviteToken();
      const member: any = {
        email,
        token,
        status: 'invited',
        invitedAt: new Date(),
        acceptedAt: null,
        invitedBy: dto?.invitedBy ? new Types.ObjectId(dto.invitedBy) : undefined,
      };
      existing.push(member);
      added.push(member);
    }

    (board as any).members = existing;
    await board.save();

    return { boardId, members: (board as any).members || [], added };
  }

  async acceptInvite(token: string) {
    const t = String(token || '').trim();
    if (!t)
      throw new HttpException('Invalid token', HttpStatus.BAD_REQUEST);

    const board = await this.BoardModel.findOne({ 'members.token': t });
    if (!board)
      throw new HttpException('Invite not found', HttpStatus.NOT_FOUND);

    const members: any[] = Array.isArray((board as any).members)
      ? (board as any).members
      : [];
    const member = members.find((m) => String(m?.token) === t);
    if (!member)
      throw new HttpException('Invite not found', HttpStatus.NOT_FOUND);

    if (member.status !== 'active') {
      member.status = 'active';
      member.acceptedAt = new Date();
      await board.save();
    }

    const boardId = String(board._id);
    const data = await this.getBoard(boardId, t);
    return {
      ...data,
      memberEmail: member.email,
      token: t,
    };
  }

  async createBoard(dto: CreateBoardDTO) {
    try {
      const board = await this.BoardModel.create({
        title: dto.title,
        description: dto.description ?? '',
        createdBy: new Types.ObjectId(dto.createdBy),
        organisationId: dto.organisationId,
      });
      return board;
    } catch (err: any) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  async updateBoard(boardId: string, dto: UpdateBoardDTO) {
    const board = await this.BoardModel.findById(boardId);
    if (!board)
      throw new HttpException('Board not found', HttpStatus.NOT_FOUND);

    if (dto.title !== undefined) board.title = dto.title;
    if (dto.description !== undefined) board.description = dto.description;

    await board.save();
    return board;
  }

  async deleteBoard(boardId: string) {
    const board = await this.BoardModel.findById(boardId);
    if (!board)
      throw new HttpException('Board not found', HttpStatus.NOT_FOUND);

    await this.CardModel.deleteMany({ boardId });
    await this.ColumnModel.deleteMany({ boardId });
    await this.BoardModel.deleteOne({ _id: boardId });

    return { message: 'success' };
  }

  async getBoard(boardId: string, token?: string) {
    const board = await this.BoardModel.findById(boardId).lean();
    if (!board)
      throw new HttpException('Board not found', HttpStatus.NOT_FOUND);

    let memberEmail: string | null = null;
    if (token) {
      const m = (board?.members || []).find((x: any) => String(x?.token) === String(token));
      if (!m)
        throw new HttpException('Invalid board token', HttpStatus.FORBIDDEN);
      memberEmail = m?.email || null;
    }

    const columns = await this.ColumnModel.find({ boardId })
      .sort({ position: 1 })
      .lean();
    const cards = await this.populateCardQuery(this.CardModel.find({ boardId }))
      .sort({ columnId: 1, position: 1 })
      .lean();

    return { board, columns, cards, memberEmail };
  }

  // ---------- Columns ----------
  private async nextColumnPosition(boardId: string): Promise<number> {
    const last = await this.ColumnModel.findOne({ boardId })
      .sort({ position: -1 })
      .lean();
    return last?.position ? last.position + 1000 : 1000;
  }

  async createColumn(boardId: string, dto: CreateColumnDTO) {
    const position =
      dto.position !== undefined
        ? dto.position
        : await this.nextColumnPosition(boardId);

    const col = await this.ColumnModel.create({
      boardId,
      title: dto.title,
      position,
      emailContent: dto.emailContent ?? '',
      createdBy: new Types.ObjectId(dto.createdBy),
    });

    this.socket.emitToBoard(boardId, 'kanban:columnCreated', col);
    return col;
  }

  async updateColumn(columnId: string, dto: UpdateColumnDTO) {
    const col = await this.ColumnModel.findById(columnId);
    if (!col) throw new HttpException('Column not found', HttpStatus.NOT_FOUND);

    if (dto.title !== undefined) col.title = dto.title;
    if (dto.position !== undefined) col.position = dto.position;
    if (dto.emailContent !== undefined) col.emailContent = dto.emailContent;

    await col.save();

    this.socket.emitToBoard(String(col.boardId), 'kanban:columnUpdated', col);
    return col;
  }

  async deleteColumn(columnId: string) {
    const col = await this.ColumnModel.findById(columnId);
    if (!col) throw new HttpException('Column not found', HttpStatus.NOT_FOUND);

    const boardId = String(col.boardId);

    await this.CardModel.deleteMany({ columnId });
    await this.ColumnModel.deleteOne({ _id: columnId });

    this.socket.emitToBoard(boardId, 'kanban:columnDeleted', {
      boardId,
      columnId,
    });

    return { message: 'success' };
  }

  // ---------- Cards ----------
  private async nextCardPosition(columnId: string): Promise<number> {
    const last = await this.CardModel.findOne({ columnId })
      .sort({ position: -1 })
      .lean();
    return last?.position ? last.position + 1000 : 1000;
  }

  async createCard(columnId: string, dto: CreateCardDTO) {
    const column = await this.ColumnModel.findById(columnId).lean();
    if (!column)
      throw new HttpException('Column not found', HttpStatus.NOT_FOUND);

    // Guest mode: createdBy may be missing. In that case we attribute the card to the board/column creator.
    const createdByRaw = dto.createdBy || (column as any).createdBy;
    if (!createdByRaw)
      throw new HttpException('Missing createdBy', HttpStatus.BAD_REQUEST);
    const createdById = new Types.ObjectId(String(createdByRaw));

    const position = await this.nextCardPosition(columnId);

    const created = await this.CardModel.create({
      boardId: column.boardId,
      columnId,
      title: dto.title,
      description: dto.description ?? '',
      position,
      email: dto.email ?? '',
      createdBy: createdById,
      completed: false,
      assignedEmails: [],
      activity: [
        {
          type: 'created',
          message: `Card created in list "${column.title}"`,
          userId: createdById,
          actorEmail: dto.actorEmail,
          createdAt: new Date(),
        },
      ],
    });

    const card = await this.findPopulatedCard(String(created._id));
    this.socket.emitToBoard(String(column.boardId), 'kanban:cardCreated', card);
    return card;
  }

  async updateCard(cardId: string, dto: UpdateCardDTO) {
    const card = await this.CardModel.findById(cardId);
    if (!card) throw new HttpException('Card not found', HttpStatus.NOT_FOUND);

    if (dto.title !== undefined) card.title = dto.title;
    if (dto.description !== undefined) card.description = dto.description;

    if (dto.labels !== undefined) card.labels = dto.labels as any;

    if (dto.startDate !== undefined) {
      card.startDate = dto.startDate ? new Date(dto.startDate) : null;
    }
    if (dto.dueDate !== undefined) {
      card.dueDate = dto.dueDate ? new Date(dto.dueDate) : null;
    }

    if (dto.members !== undefined) {
      card.members = dto.members.map((id) => new Types.ObjectId(id)) as any;
    }

    if (dto.email !== undefined) {
      card.email = dto.email;
    }

    if (dto.checklists !== undefined) {
      // We accept the whole checklists array from the UI (simple & flexible)
      card.checklists = dto.checklists as any;
    }

    if (dto.completed !== undefined) {
      const next = Boolean(dto.completed);
      if ((card as any).completed !== next) {
        (card as any).completed = next;
        card.activity.push({
          type: 'completed',
          message: next ? 'Marked as completed' : 'Marked as not completed',
          actorEmail: dto.actorEmail,
          createdAt: new Date(),
        } as any);
      }
    }

    if (dto.assignedEmails !== undefined) {
      (card as any).assignedEmails = this.normalizeEmails(dto.assignedEmails as any);
      card.activity.push({
        type: 'assigned',
        message: 'Assignees updated',
        actorEmail: dto.actorEmail,
        createdAt: new Date(),
      } as any);
    }

    // Optional: add an activity entry (you can pass userId in frontend and store it here)
    card.activity.push({
      type: 'updated',
      message: 'Card updated',
      actorEmail: dto.actorEmail,
      createdAt: new Date(),
    } as any);

    await card.save();

    const populated = await this.findPopulatedCard(String(card._id));
    this.socket.emitToBoard(
      String(card.boardId),
      'kanban:cardUpdated',
      populated,
    );
    return populated;
  }

  async deleteCard(cardId: string) {
    const card = await this.CardModel.findById(cardId);
    if (!card) throw new HttpException('Card not found', HttpStatus.NOT_FOUND);

    const boardId = String(card.boardId);
    await this.CardModel.deleteOne({ _id: cardId });

    this.socket.emitToBoard(boardId, 'kanban:cardDeleted', { boardId, cardId });
    return { message: 'success' };
  }

  // ---------- Comments / Attachments ----------
  async addComment(cardId: string, dto: AddCommentDTO) {
    const card = await this.CardModel.findById(cardId);
    if (!card) throw new HttpException('Card not found', HttpStatus.NOT_FOUND);

    const userObjId = dto.userId ? new Types.ObjectId(dto.userId) : undefined;

    card.comments.push({
      userId: userObjId,
      userEmail: dto.actorEmail,
      text: dto.text,
      createdAt: new Date(),
    } as any);

    card.activity.push({
      type: 'commented',
      message: 'New comment added',
      userId: userObjId,
      actorEmail: dto.actorEmail,
      createdAt: new Date(),
    } as any);

    await card.save();

    const populated = await this.findPopulatedCard(String(card._id));
    this.socket.emitToBoard(
      String(card.boardId),
      'kanban:cardUpdated',
      populated,
    );
    return populated;
  }

  async deleteComment(cardId: string, commentId: string) {
    const card = await this.CardModel.findById(cardId);
    if (!card) throw new HttpException('Card not found', HttpStatus.NOT_FOUND);

    card.comments = (card.comments || []).filter(
      (c: any) => String(c._id) !== String(commentId),
    ) as any;

    await card.save();

    const populated = await this.findPopulatedCard(String(card._id));
    this.socket.emitToBoard(
      String(card.boardId),
      'kanban:cardUpdated',
      populated,
    );
    return populated;
  }

  async addAttachments(cardId: string, dto: AddAttachmentsDTO) {
    const card = await this.CardModel.findById(cardId);
    if (!card) throw new HttpException('Card not found', HttpStatus.NOT_FOUND);

    const userObjId = dto.userId ? new Types.ObjectId(dto.userId) : undefined;

    dto.filenames.forEach((filename, index) => {
      card.attachments.push({
        filename,
        originalName: dto.originalNames?.[index],
        uploadedBy: userObjId,
        uploadedAt: new Date(),
      } as any);
    });

    card.activity.push({
      type: 'attachment',
      message: `${dto.filenames.length} file(s) added`,
      userId: userObjId,
      createdAt: new Date(),
    } as any);

    await card.save();

    const populated = await this.findPopulatedCard(String(card._id));
    this.socket.emitToBoard(
      String(card.boardId),
      'kanban:cardUpdated',
      populated,
    );
    return populated;
  }

  async removeAttachment(cardId: string, attachmentId: string) {
    const card = await this.CardModel.findById(cardId);
    if (!card) throw new HttpException('Card not found', HttpStatus.NOT_FOUND);

    card.attachments = (card.attachments || []).filter(
      (a: any) => String(a._id) !== String(attachmentId),
    ) as any;

    await card.save();

    const populated = await this.findPopulatedCard(String(card._id));
    this.socket.emitToBoard(
      String(card.boardId),
      'kanban:cardUpdated',
      populated,
    );
    return populated;
  }

  // ---------- Move / Reorder ----------
  async moveCard(cardId: string, dto: MoveCardDTO) {
    const card = await this.CardModel.findById(cardId);
    if (!card) throw new HttpException('Card not found', HttpStatus.NOT_FOUND);

    const boardId = String(card.boardId);
    const fromColumnId = String(card.columnId);

    const toColumn = await this.ColumnModel.findById(dto.toColumnId).lean();
    if (!toColumn)
      throw new HttpException(
        'Destination column not found',
        HttpStatus.NOT_FOUND,
      );

    card.columnId = new Types.ObjectId(dto.toColumnId) as any;
    card.position = dto.position;

    // Activity message
    const movedBy = dto.movedBy ? new Types.ObjectId(dto.movedBy) : undefined;
    const fromTitle = dto.fromColumnTitle;
    const toTitle = dto.toColumnTitle ?? toColumn.title;
    const msg =
      fromTitle && toTitle
        ? `Moved from "${fromTitle}" to "${toTitle}"`
        : `Moved to "${toTitle}"`;

    card.activity.push({
      type: 'moved',
      message: msg,
      userId: movedBy,
      actorEmail: dto.actorEmail,
      createdAt: new Date(),
      meta: {
        fromColumnId,
        toColumnId: dto.toColumnId,
      },
    } as any);

    await card.save();

    const populated = await this.findPopulatedCard(String(card._id));

    // Realtime: notify all users in that board room
    this.socket.emitToBoard(boardId, 'kanban:cardMoved', {
      boardId,
      cardId,
      fromColumnId,
      toColumnId: dto.toColumnId,
      position: dto.position,
      toColumnEmailContent: toColumn.emailContent ?? '',
      cardEmail: card.email || null,
      movedBy: dto.movedBy,
      movedAt: new Date().toISOString(),
    });

    // Also emit cardUpdated so clients can refresh card details
    this.socket.emitToBoard(boardId, 'kanban:cardUpdated', populated);

    return populated;
  }
}
