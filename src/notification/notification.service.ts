import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as moment from 'moment';
import { SocketGateway } from 'src/socketIO/socket.gateway';
import { notifConfigService } from './../notifConfig/notifConfig.service';
import {
  NotificationDocument,
  NotificationEntity,
} from 'src/notification/notification.schema';

export interface NotifDTO {
  type: string;
  title: string;
  subtitle?: string;
  link?: string;
  avatarIcon?: string;
  avatarContent?: string;
  color?: string;
  img?: string;
}

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    @InjectModel('Notification')
    private readonly NotificationModel: Model<NotificationDocument>,
    private readonly socketGateway: SocketGateway,
    private readonly notifConfigService: notifConfigService,
  ) {}

  // ── WRITE ────────────────────────────────────────────────────────────────────

  /**
   * Point d'entrée unique pour créer une notification.
   * Remplace les 20 méthodes addNotif() dupliquées dans tous les services.
   * Émet le socket directement (plus de Change Stream).
   */
  async addNotif(userId: string | any, notifDTO: NotifDTO): Promise<void> {
    // Garantit un string pur — certains appelants passent un ObjectId directement
    const userIdStr: string = userId?.toString?.() ?? String(userId);
    try {
      await this.NotificationModel.create({
        userId: new Types.ObjectId(userIdStr),
        ...notifDTO,
        isOpened: false,
        readAt: null,
      });

      // Emit socket direct avec un string pur pour que userId === user._id côté frontend
      this.socketGateway.sendFromServerToClient(
        { userId: userIdStr, type: notifDTO.type },
        'notif',
      );
    } catch (err) {
      this.logger.error(`addNotif failed for userId=${userIdStr}: ${err.message}`);
    }
  }

  // ── READ ─────────────────────────────────────────────────────────────────────

  /**
   * Retourne les notifications paginées avec groupement fonctionnel.
   * - limit / skip : pagination côté serveur (30 par défaut)
   * - total : count total pour le frontend (scroll infini)
   * - unreadCount : badge (non lues des 7 derniers jours)
   * - Groupement : plusieurs notifs du même type le même jour → 1 entrée groupée
   * - Auto-archive : les notifs lues de plus de 7 jours sont masquées (pas supprimées, TTL s'en charge)
   */
  async findnotifByUserId(
    userId: string,
    limit = 30,
    skip = 0,
  ): Promise<any> {
    const userObjId = new Types.ObjectId(userId);

    // Config filtre par type (notifConfig)
    const notigConfig = await this.notifConfigService.findnotifConfigByUserId(userId).catch(() => null);
    // Tableau vide = pas de config → pas de filtre (afficher tous les types)
    const allowedTypes: string[] | null =
      notigConfig?.listNotificationModule?.length ? notigConfig.listNotificationModule : null;

    const typeFilter = allowedTypes ? { type: { $in: allowedTypes } } : {};

    // Masquer les notifs lues de plus de 7 jours (UX : auto-archivage)
    const sevenDaysAgo = moment().subtract(7, 'days').toDate();
    const visibilityFilter = {
      $or: [
        { isOpened: false },
        { isOpened: true, readAt: { $gte: sevenDaysAgo } },
      ],
    };

    const baseQuery = {
      userId: userObjId,
      ...typeFilter,
      ...visibilityFilter,
    };

    // Compte total + non lues en parallèle
    const [total, unreadCount, rawNotifs] = await Promise.all([
      this.NotificationModel.countDocuments(baseQuery),
      this.NotificationModel.countDocuments({
        userId: userObjId,
        isOpened: false,
        createdAt: { $gte: moment().subtract(7, 'days').toDate() },
        ...(allowedTypes ? { type: { $in: allowedTypes } } : {}),
      }),
      this.NotificationModel.find(baseQuery)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
    ]);

    // Groupement fonctionnel : même type + même jour → 1 entrée
    const grouped = this._groupNotifications(rawNotifs);

    return { list: grouped, total, unreadCount };
  }

  /**
   * Compte uniquement les non lues des 7 derniers jours — pour le badge navbar.
   */
  async countUnread(userId: string): Promise<{ unreadCount: number }> {
    const unreadCount = await this.NotificationModel.countDocuments({
      userId: new Types.ObjectId(userId),
      isOpened: false,
      createdAt: { $gte: moment().subtract(7, 'days').toDate() },
    });
    return { unreadCount };
  }

  // ── MARK AS READ ──────────────────────────────────────────────────────────────

  async updateNotifByUserID(userId: string, notifId: string): Promise<any> {
    const updated = await this.NotificationModel.findOneAndUpdate(
      { _id: new Types.ObjectId(notifId), userId: new Types.ObjectId(userId) },
      { isOpened: true, readAt: new Date() },
      { new: true, lean: true },
    );
    if (!updated) {
      throw new HttpException('notif not found', HttpStatus.NOT_FOUND);
    }
    return updated;
  }

  async updateAllNotifByUserID(userId: string): Promise<any> {
    const result = await this.NotificationModel.updateMany(
      { userId: new Types.ObjectId(userId), isOpened: false },
      { isOpened: true, readAt: new Date() },
    );
    return result;
  }

  // ── DELETE ───────────────────────────────────────────────────────────────────

  async deletenotif(userId: string, notifId: string): Promise<any> {
    const deleted = await this.NotificationModel.findOneAndDelete({
      _id: new Types.ObjectId(notifId),
      userId: new Types.ObjectId(userId),
    }).lean();
    if (!deleted) {
      throw new HttpException('notif not found', HttpStatus.NOT_FOUND);
    }
    return deleted;
  }

  async deleteAllnotif(userId: string): Promise<any> {
    const result = await this.NotificationModel.deleteMany({
      userId: new Types.ObjectId(userId),
    });
    return result;
  }

  // ── GROUPEMENT FONCTIONNEL ────────────────────────────────────────────────────

  /**
   * Groupe les notifications du même type sur la même journée.
   * Ex : 3 CRA soumis le même jour → 1 entrée "3 consultants ont soumis leur CRA"
   */
  private _groupNotifications(notifs: any[]): any[] {
    const GROUPABLE_TYPES = ['CRA', 'managementfees', 'CompteRes'];

    const grouped: any[] = [];
    const groupMap = new Map<string, any>();

    for (const notif of notifs) {
      const day = moment(notif.createdAt).format('YYYY-MM-DD');
      const key = `${notif.type}__${day}`;

      if (GROUPABLE_TYPES.includes(notif.type)) {
        if (groupMap.has(key)) {
          const existing = groupMap.get(key);
          existing._count += 1;
          existing._ids.push(notif._id);
          existing.subtitle = this._groupSubtitle(notif.type, existing._count);
          existing.title = this._groupTitle(notif.type, existing._count);
        } else {
          const entry = {
            ...notif,
            _count: 1,
            _ids: [notif._id],
            _grouped: false,
          };
          groupMap.set(key, entry);
          grouped.push(entry);
        }
      } else {
        grouped.push({ ...notif, _count: 1, _ids: [notif._id], _grouped: false });
      }
    }

    // Marquer les groupes de plus de 1 élément
    for (const entry of grouped) {
      if (entry._count > 1) entry._grouped = true;
    }

    return grouped;
  }

  private _groupTitle(type: string, count: number): string {
    switch (type) {
      case 'CRA': return `${count} consultant${count > 1 ? 's' : ''} ont soumis leur CRA`;
      case 'managementfees': return `${count} note${count > 1 ? 's' : ''} de frais créée${count > 1 ? 's' : ''}`;
      case 'CompteRes': return `${count} compte${count > 1 ? 's' : ''} résultat mis à jour`;
      default: return `${count} nouvelles notifications`;
    }
  }

  private _groupSubtitle(type: string, count: number): string {
    switch (type) {
      case 'CRA': return `${count} CRA en attente de validation`;
      case 'managementfees': return `${count} NDF en attente de validation`;
      case 'CompteRes': return `${count} mises à jour`;
      default: return `${count} éléments`;
    }
  }
}
