import { Injectable, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Model, Types } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import * as moment from 'moment';
import { isEmpty } from 'lodash';

import { NoteFrais, NoteFraisDocument } from './NoteFrais.schema';
import { CreateNoteFraisDTO } from './dtos/NoteFrais-dto';
import { UserService } from 'src/user/user.service';
import { NotificationService } from '../notification/notification.service';
import { ComplianceAgentService } from '../ComplianceAgent/ComplianceAgent.service';

@Injectable()
export class NoteFraisService {
  private readonly logger = new Logger(NoteFraisService.name);

  constructor(
    @InjectModel('NoteFrais')
    private readonly NoteFraisModel: Model<NoteFraisDocument>,
    private readonly userService: UserService,
    private readonly notificationService: NotificationService,
    private readonly complianceAgentService: ComplianceAgentService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  // ─────────────────────────────────────────────
  // HELPERS
  // ─────────────────────────────────────────────

  private getUserDisplayName(user: any): string {
    return (
      user?.profileData?.header?.username ||
      user?.profileData?.header?.fullName ||
      user?.name ||
      'Utilisateur'
    );
  }

  private buildNoteFraisQuery(filter: any): Record<string, any> {
    const query: Record<string, any> = {};

    if (filter?.month) {
      query.month = {
        $regex: `^${filter.month}`,
        $options: 'i',
      };
    }

    if (!isEmpty(filter?.status)) {
      query.status = { $in: filter.status };
    }

    if (!isEmpty(filter?.type)) {
      query.type = { $in: filter.type };
    }

    if (!isEmpty(filter?.refcaturable)) {
      query.refacturable = {
        $in: filter.refcaturable.map((v: string) => v === 'true'),
      };
    }

    // Compliance filter (server-side)
    if (filter?.complianceFilter === 'conforme') {
      query.complianceScore = { $gte: 80 };
    } else if (filter?.complianceFilter === 'non_conforme') {
      query.complianceScore = { $lt: 80, $exists: true, $ne: null };
    } else if (filter?.complianceFilter === 'doublon') {
      query['complianceDetails.isDuplicate'] = true;
    } else if (filter?.complianceFilter === 'non_analysee') {
      query.complianceScore = { $exists: false };
    }

    // Refacturable client filter
    if (filter?.refFilter === 'true') {
      query.refacturable = true;
    } else if (filter?.refFilter === 'false') {
      query.refacturable = false;
    }

    return query;
  }

  private applyJsFilters(data: any[], filter: any): any[] {
    let result = data;

    if (filter?.searchTerm) {
      const term = filter.searchTerm.toLowerCase();
      result = result.filter((el: any) =>
        el.userId?.profileData?.header?.username
          ?.toLowerCase()
          .includes(term),
      );
    }

    if (!isEmpty(filter?.company)) {
      result = result.filter((el: any) =>
        filter.company.includes(el?.userId?.client?.name),
      );
    }

    return result;
  }

  // ─────────────────────────────────────────────
  // CREATE
  // ─────────────────────────────────────────────

  async addNoteFrais(CreateNoteFraisDTO: CreateNoteFraisDTO): Promise<any> {
    // ✅ Assurer que userId est un ObjectId
    if (CreateNoteFraisDTO.userId && typeof CreateNoteFraisDTO.userId === 'string') {
      (CreateNoteFraisDTO as any).userId = new Types.ObjectId(CreateNoteFraisDTO.userId);
    }
    const createdNoteFrais = await this.NoteFraisModel.create(CreateNoteFraisDTO);

    await createdNoteFrais.populate({
      path: 'userId',
      select: 'profileData name',
    });

    const populatedUser = createdNoteFrais?.userId as any;

    const userName = this.getUserDisplayName(populatedUser);
    const consultantId = populatedUser?._id?.toString?.() || '';

    const link = consultantId
      ? `/pages/managementfees?userId=${consultantId}&searchTerm=${encodeURIComponent(
          userName,
        )}&month=${createdNoteFrais.month}`
      : `/pages/managementfees?searchTerm=${encodeURIComponent(
          userName,
        )}&month=${createdNoteFrais.month}`;

    const notifAdmin = {
      avatarIcon: 'Users',
      color: '',
      avatarContent: '',
      img: '',
      type: 'managementfees',
      link,
      title: `${userName} a créé une note de frais`,
      subtitle: 'En attente de validation',
    };

    // ✅ Envoi en parallèle
    const adminList = await this.userService.findadminUser();
    await Promise.all(
      adminList.map((admin: any) => this.notificationService.addNotif(admin._id.toString(), notifAdmin)),
    );

    // Analyse conformité en arrière-plan (ne bloque pas la réponse)
    if (createdNoteFrais.file) {
      const id = (createdNoteFrais as any)._id?.toString();
      setImmediate(() =>
        this.complianceAgentService.analyzeById(id).catch((e) =>
          this.logger.error(`Compliance analyze failed: ${e.message}`),
        ),
      );
    }

    if ((createdNoteFrais as any).status === 'validated' && (createdNoteFrais as any).month) {
      this.eventEmitter.emit('dashboard.refresh', { month: (createdNoteFrais as any).month });
    }

    return createdNoteFrais;
  }

  // ─────────────────────────────────────────────
  // UPDATE
  // ─────────────────────────────────────────────

  async updateNoteFrais(
    id: string,
    CreateNoteFraisDTO: CreateNoteFraisDTO,
  ): Promise<any> {
    const noteFrais = await this.NoteFraisModel.findById(id).lean();

    if (!noteFrais) {
      throw new HttpException('NoteFrais Not exist', HttpStatus.NOT_FOUND);
    }

    try {
      const updated = await this.NoteFraisModel.findByIdAndUpdate(
        id,
        {
          $set: {
            type: CreateNoteFraisDTO.type || (noteFrais as any).type,
            status: CreateNoteFraisDTO.status || (noteFrais as any).status,
            detailsKM:
              CreateNoteFraisDTO.detailsKM || (noteFrais as any).detailsKM,
            amount: CreateNoteFraisDTO.amount || (noteFrais as any).amount,
            file: CreateNoteFraisDTO.file || (noteFrais as any).file,
            month: CreateNoteFraisDTO.month || (noteFrais as any).month,
            description: CreateNoteFraisDTO.description,
            rejectionReason: CreateNoteFraisDTO.rejectionReason,
            refacturable: CreateNoteFraisDTO.refacturable,
            reqDate: CreateNoteFraisDTO.reqDate,
            commentaire: CreateNoteFraisDTO.commentaire,
          },
        },
        { new: true, lean: true },
      );

      // Re-analyser si le fichier ou le montant a changé
      const fileChanged = CreateNoteFraisDTO.file && CreateNoteFraisDTO.file !== (noteFrais as any).file;
      const amountChanged = CreateNoteFraisDTO.amount && CreateNoteFraisDTO.amount !== (noteFrais as any).amount;

      if (fileChanged || amountChanged) {
        setImmediate(() =>
          this.complianceAgentService.analyzeById(id).catch((e) =>
            this.logger.error(`Compliance analyze failed: ${e.message}`),
          ),
        );
      }

      // Recalcul dashboard si la NDF est validée ou était validée avant modification
      const statusChanged = CreateNoteFraisDTO.status && CreateNoteFraisDTO.status !== (noteFrais as any).status;
      const isOrWasValidated =
        CreateNoteFraisDTO.status === 'validated' ||
        (noteFrais as any).status === 'validated';
      if (isOrWasValidated || statusChanged) {
        const month = CreateNoteFraisDTO.month || (noteFrais as any).month;
        if (month) this.eventEmitter.emit('dashboard.refresh', { month });
      }

      return updated;
    } catch (err) {
      throw new HttpException(`Error: ${err.message}`, HttpStatus.BAD_REQUEST);
    }
  }

  // ─────────────────────────────────────────────
  // DELETE
  // ─────────────────────────────────────────────

  async deleteNoteFrais(id: string): Promise<any> {
    const deleted = await this.NoteFraisModel.findOneAndDelete(
      { _id: id },
    ).lean();

    if (!deleted) {
      throw new HttpException('NoteFrais Not Found', HttpStatus.NOT_FOUND);
    }

    // Recalcul dashboard si la NDF supprimée était validée
    if ((deleted as any).status === 'validated' && (deleted as any).month) {
      this.eventEmitter.emit('dashboard.refresh', { month: (deleted as any).month });
    }

    return deleted;
  }

  // ─────────────────────────────────────────────
  // READ — ALL
  // ─────────────────────────────────────────────

  async findNoteFraiss(): Promise<any[]> {
    const result = await this.NoteFraisModel.find()
      .populate({
        path: 'userId',
        model: 'User',
        select: 'profileData name client',
      })
      .lean();

    if (!result) {
      throw new HttpException('Not Data Found', HttpStatus.NOT_FOUND);
    }

    return result;
  }

  // ─────────────────────────────────────────────
  // READ — FILTER ADMIN (retourne tableau direct)
  // ─────────────────────────────────────────────

  async findNoteFraisByFilter(filter: any): Promise<{ data: any[]; total: number; totalAmount: number }> {
    const query = this.buildNoteFraisQuery(filter);

    const page = Math.max(0, Number(filter?.page) || 0);
    const limit = Math.min(100, Math.max(1, Number(filter?.limit) || 10));

    // Fetch all filtered docs (JS filters on populated fields require full scan)
    const allData = await this.NoteFraisModel.find(query)
      .populate({
        path: 'userId',
        select: 'profileData name client',
        populate: {
          path: 'client',
          model: 'Company',
          select: 'name',
        },
      })
      .lean()
      .sort({ createdAt: -1 });

    // Apply JS filters (searchTerm, company — require populated fields)
    const filtered = this.applyJsFilters(allData, filter);

    const total = filtered.length;
    const totalAmount = filtered.reduce((sum: number, nf: any) => sum + (Number(nf?.amount) || 0), 0);
    const data = filtered.slice(page * limit, (page + 1) * limit);

    return { data, total, totalAmount };
  }

  // ─────────────────────────────────────────────
  // READ — FILTER BY USER (retourne tableau direct)
  // ─────────────────────────────────────────────

  async findNoteFraisByUserIdByFilter(
    filter: any,
    userId: string,
  ): Promise<any[]> {
    // ✅ userId : chercher les deux formats (ObjectId et string) pour compatibilité
    const userObjId = new Types.ObjectId(userId);
    const query = {
      ...this.buildNoteFraisQuery(filter),
      userId: { $in: [userObjId, userId] },
    };

    const data = await this.NoteFraisModel.find(query)
      .populate({
        path: 'userId',
        select: 'profileData name client',
        populate: {
          path: 'client',
          model: 'Company',
          select: 'name',
        },
      })
      .lean()
      .sort({ createdAt: -1 });

    if (!data) {
      throw new HttpException('Not Data Found', HttpStatus.NOT_FOUND);
    }

    const filtered = this.applyJsFilters(data, filter);
    const page = filter?.page ?? 1;
    const perPage = filter?.perPage ?? 0;
    if (perPage > 0) {
      const total = filtered.length;
      const start = (page - 1) * perPage;
      return { data: filtered.slice(start, start + perPage), total, page, perPage } as any;
    }
    return filtered;
  }

  // ─────────────────────────────────────────────
  // READ — BY USER ID
  // ─────────────────────────────────────────────

  async findNoteFraisByUserId(userId: string): Promise<any[]> {
    const result = await this.NoteFraisModel.find({ userId: { $in: [new Types.ObjectId(userId), userId] } })
      .populate({
        path: 'userId',
        model: 'User',
        select: 'profileData',
      })
      .lean()
      .sort({ createdAt: -1 });

    if (!result) {
      throw new HttpException('NoteFrais Not Found', HttpStatus.NOT_FOUND);
    }

    return result;
  }

  // ─────────────────────────────────────────────
  // READ — LATEST BY USER
  // ─────────────────────────────────────────────

  async findNoteFraisByUserIdLatest(userId: string): Promise<any> {
    const result = await this.NoteFraisModel.findOne(
      { userId: { $in: [new Types.ObjectId(userId), userId] } },
      {},
      { sort: { month: -1 } },
    )
      .populate({
        path: 'userId',
        model: 'User',
        select: 'profileData',
      })
      .lean();

    if (!result) {
      throw new HttpException('NoteFrais Not Found', HttpStatus.NOT_FOUND);
    }

    return result;
  }

  // ─────────────────────────────────────────────
  // READ — LATEST BY USER + TYPE
  // ─────────────────────────────────────────────

  async findNoteFraisByUserIdTypeLatest(
    userId: string,
    type: string,
  ): Promise<any> {
    const result = await this.NoteFraisModel.findOne(
      { userId, type },
      {},
      { sort: { month: -1 } },
    )
      .populate({
        path: 'userId',
        model: 'User',
        select: 'profileData',
      })
      .lean();

    if (!result) {
      throw new HttpException('NoteFrais Not Found', HttpStatus.NOT_FOUND);
    }

    return result;
  }

  // ─────────────────────────────────────────────
  // READ — BY USER + MONTH
  // ─────────────────────────────────────────────

  async findNoteFraisByUserAndMonth(
    userId: string,
    month: string,
  ): Promise<any[]> {
    const result = await this.NoteFraisModel.find({ userId, month }).lean();

    if (!result) {
      throw new HttpException('NoteFrais Not Found', HttpStatus.NOT_FOUND);
    }

    return result;
  }

  // ─────────────────────────────────────────────
  // READ — VALIDATED BY MONTH
  // ─────────────────────────────────────────────

  async findNoteFraisByMonthValid(month: string): Promise<any[]> {
    const result = await this.NoteFraisModel.find({
      status: 'validated',
      month,
    }).lean();

    if (!result) {
      throw new HttpException('NoteFrais Not Found', HttpStatus.NOT_FOUND);
    }

    return result;
  }

  // ─────────────────────────────────────────────
  // READ — VALIDATED BY USER + MONTH
  // ─────────────────────────────────────────────

  async findNoteFraisByUserAndMonthValid(
    userId: string,
    month: string,
  ): Promise<any[]> {
    const result = await this.NoteFraisModel.find({
      userId,
      month,
      status: 'validated',
      refacturable: false,
    }).lean();

    if (!result) {
      throw new HttpException('NoteFrais Not Found', HttpStatus.NOT_FOUND);
    }

    return result;
  }

  // ─────────────────────────────────────────────
  // READ — BY ID
  // ─────────────────────────────────────────────

  async findNoteFraisById(id: string): Promise<any> {
    const result = await this.NoteFraisModel.findById(id)
      .populate({
        path: 'userId',
        model: 'User',
        select: 'profileData',
      })
      .lean();

    if (!result) {
      throw new HttpException('Not Data Found', HttpStatus.NOT_FOUND);
    }

    return result;
  }
}
