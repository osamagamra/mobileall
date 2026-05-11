/**
 * Tests E2E — NotificationService
 *
 * Modele Mongoose et dependances mockes — pas de connexion DB reelle.
 *
 * Cas couverts :
 *  addNotif       : 1-3
 *  findnotif      : 4-9
 *  countUnread    : 10-11
 *  updateOne      : 12-13
 *  updateAll      : 14
 *  deleteOne      : 15-16
 *  deleteAll      : 17
 *  Groupement     : 18-23
 *  Schema / TTL   : 24-25
 */

import { HttpException } from '@nestjs/common';
import { Types } from 'mongoose';
import { NotificationService } from '../src/notification/notification.service';
import { NotificationSchema } from '../src/notification/notification.schema';

// ── Helpers ────────────────────────────────────────────────────────────────────

const USER_ID = new Types.ObjectId().toString();
const NOTIF_ID = new Types.ObjectId().toString();

const NOTIF_DTO = {
  type: 'managementfees',
  title: 'NDF creee',
  subtitle: 'En attente de validation',
  link: '/pages/managementfees',
  avatarIcon: 'Users',
};

function makeDoc(overrides: Partial<any> = {}) {
  return {
    _id: new Types.ObjectId(),
    userId: new Types.ObjectId(USER_ID),
    type: 'managementfees',
    title: 'NDF creee',
    subtitle: 'En attente de validation',
    isOpened: false,
    readAt: null,
    createdAt: new Date(),
    ...overrides,
  };
}

function makeModel(overrides: Partial<any> = {}) {
  const findChain = {
    sort: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue(overrides.findResult ?? []),
  };

  return {
    create: jest.fn().mockResolvedValue(makeDoc()),
    find: jest.fn().mockReturnValue(findChain),
    findOneAndUpdate: jest.fn().mockResolvedValue(overrides.findOneAndUpdateResult ?? null),
    findOneAndDelete: jest.fn().mockReturnValue({
      lean: jest.fn().mockResolvedValue(overrides.findOneAndDeleteResult ?? null),
    }),
    countDocuments: jest.fn().mockResolvedValue(overrides.countResult ?? 0),
    updateMany: jest.fn().mockResolvedValue({ modifiedCount: 1 }),
    deleteMany: jest.fn().mockResolvedValue({ deletedCount: 1 }),
    ...overrides,
  };
}

function makeService(modelOverrides: Partial<any> = {}, configResult: any = null) {
  const model = makeModel(modelOverrides);

  const socketGateway = {
    sendFromServerToClient: jest.fn(),
  };

  const notifConfig = {
    findnotifConfigByUserId: configResult instanceof Error
      ? jest.fn().mockRejectedValue(configResult)
      : jest.fn().mockResolvedValue(configResult),
  };

  const service = new NotificationService(
    model as any,
    socketGateway as any,
    notifConfig as any,
  );

  return { service, model, socketGateway, notifConfig };
}

const NO_CONFIG = new HttpException('not found', 404);

// ── addNotif ───────────────────────────────────────────────────────────────────

describe('NotificationService.addNotif', () => {

  it('[1] cree un document plat avec isOpened=false et readAt=null', async () => {
    const { service, model } = makeService();

    await service.addNotif(USER_ID, NOTIF_DTO);

    expect(model.create).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: expect.any(Types.ObjectId),
        type: NOTIF_DTO.type,
        title: NOTIF_DTO.title,
        isOpened: false,
        readAt: null,
      }),
    );
  });

  it('[2] emet un evenement socket apres la creation', async () => {
    const { service, socketGateway } = makeService();

    await service.addNotif(USER_ID, NOTIF_DTO);

    expect(socketGateway.sendFromServerToClient).toHaveBeenCalledWith(
      { userId: USER_ID, type: NOTIF_DTO.type },
      'notif',
    );
  });

  it('[3] erreur dans create() — loguee silencieusement, pas relancee', async () => {
    const model = makeModel();
    model.create = jest.fn().mockRejectedValue(new Error('DB error'));

    const socketGateway = { sendFromServerToClient: jest.fn() };
    const notifConfig = { findnotifConfigByUserId: jest.fn().mockResolvedValue(null) };

    const service = new NotificationService(
      model as any,
      socketGateway as any,
      notifConfig as any,
    );

    await expect(service.addNotif(USER_ID, NOTIF_DTO)).resolves.toBeUndefined();
    expect(socketGateway.sendFromServerToClient).not.toHaveBeenCalled();
  });
});

// ── findnotifByUserId ──────────────────────────────────────────────────────────

describe('NotificationService.findnotifByUserId', () => {

  it('[4] retourne { list, total, unreadCount }', async () => {
    const doc = makeDoc();
    const { service } = makeService({ findResult: [doc], countResult: 1 }, NO_CONFIG);

    const result = await service.findnotifByUserId(USER_ID);

    expect(result).toHaveProperty('list');
    expect(result).toHaveProperty('total');
    expect(result).toHaveProperty('unreadCount');
    expect(Array.isArray(result.list)).toBe(true);
  });

  it('[5] transmet skip et limit a la requete Mongoose', async () => {
    const { service, model } = makeService({ findResult: [] }, NO_CONFIG);

    await service.findnotifByUserId(USER_ID, 10, 20);

    const findChain = model.find();
    expect(findChain.skip).toHaveBeenCalledWith(20);
    expect(findChain.limit).toHaveBeenCalledWith(10);
  });

  it('[6] sans config utilisateur (erreur 404) — pas de filtre par type', async () => {
    const { service, model } = makeService({ findResult: [] }, NO_CONFIG);

    await service.findnotifByUserId(USER_ID);

    const query = model.find.mock.calls[0][0];
    expect(query).not.toHaveProperty('type');
  });

  it('[7] config avec listNotificationModule vide [] — pas de filtre par type (bug corrige)', async () => {
    const { service, model } = makeService(
      { findResult: [] },
      { listNotificationModule: [] },
    );

    await service.findnotifByUserId(USER_ID);

    const query = model.find.mock.calls[0][0];
    expect(query).not.toHaveProperty('type');
  });

  it('[8] config non vide — filtre { type: $in } applique', async () => {
    const { service, model } = makeService(
      { findResult: [] },
      { listNotificationModule: ['CRA', 'managementfees'] },
    );

    await service.findnotifByUserId(USER_ID);

    const query = model.find.mock.calls[0][0];
    expect(query).toHaveProperty('type');
    expect(query.type.$in).toEqual(['CRA', 'managementfees']);
  });

  it('[9] retourne list vide et total=0 quand aucune notification visible', async () => {
    const { service } = makeService({ findResult: [], countResult: 0 }, NO_CONFIG);

    const result = await service.findnotifByUserId(USER_ID);

    expect(result.list).toHaveLength(0);
    expect(result.total).toBe(0);
    expect(result.unreadCount).toBe(0);
  });
});

// ── countUnread ────────────────────────────────────────────────────────────────

describe('NotificationService.countUnread', () => {

  it('[10] retourne { unreadCount } depuis countDocuments', async () => {
    const { service } = makeService({ countResult: 5 });

    const result = await service.countUnread(USER_ID);

    expect(result).toEqual({ unreadCount: 5 });
  });

  it('[11] la requete filtre sur isOpened=false et createdAt des 7 derniers jours', async () => {
    const { service, model } = makeService({ countResult: 3 });

    await service.countUnread(USER_ID);

    const query = model.countDocuments.mock.calls[0][0];
    expect(query.isOpened).toBe(false);
    expect(query.createdAt).toHaveProperty('$gte');
    const diffDays = (Date.now() - query.createdAt.$gte.getTime()) / (1000 * 60 * 60 * 24);
    expect(diffDays).toBeCloseTo(7, 0);
  });
});

// ── updateNotifByUserID ────────────────────────────────────────────────────────

describe('NotificationService.updateNotifByUserID', () => {

  it('[12] met isOpened=true et readAt dans findOneAndUpdate', async () => {
    const updated = makeDoc({ isOpened: true, readAt: new Date() });
    const { service, model } = makeService({ findOneAndUpdateResult: updated });

    const result = await service.updateNotifByUserID(USER_ID, NOTIF_ID);

    expect(model.findOneAndUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        _id: expect.any(Types.ObjectId),
        userId: expect.any(Types.ObjectId),
      }),
      expect.objectContaining({ isOpened: true, readAt: expect.any(Date) }),
      { new: true, lean: true },
    );
    expect(result.isOpened).toBe(true);
  });

  it('[13] leve HttpException 404 si la notif est introuvable', async () => {
    const { service } = makeService({ findOneAndUpdateResult: null });

    await expect(service.updateNotifByUserID(USER_ID, NOTIF_ID))
      .rejects.toBeInstanceOf(HttpException);
  });
});

// ── updateAllNotifByUserID ─────────────────────────────────────────────────────

describe('NotificationService.updateAllNotifByUserID', () => {

  it('[14] lance updateMany sur toutes les notifs non lues de l\'utilisateur', async () => {
    const { service, model } = makeService();

    await service.updateAllNotifByUserID(USER_ID);

    expect(model.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: expect.any(Types.ObjectId),
        isOpened: false,
      }),
      expect.objectContaining({ isOpened: true, readAt: expect.any(Date) }),
    );
  });
});

// ── deletenotif ────────────────────────────────────────────────────────────────

describe('NotificationService.deletenotif', () => {

  it('[15] supprime et retourne la notif', async () => {
    const doc = makeDoc();
    const { service } = makeService({ findOneAndDeleteResult: doc });

    const result = await service.deletenotif(USER_ID, NOTIF_ID);

    expect(result).toMatchObject({ type: doc.type });
  });

  it('[16] leve HttpException 404 si introuvable', async () => {
    const { service } = makeService({ findOneAndDeleteResult: null });

    await expect(service.deletenotif(USER_ID, NOTIF_ID))
      .rejects.toBeInstanceOf(HttpException);
  });
});

// ── deleteAllnotif ─────────────────────────────────────────────────────────────

describe('NotificationService.deleteAllnotif', () => {

  it('[17] lance deleteMany filtre par userId', async () => {
    const { service, model } = makeService();

    await service.deleteAllnotif(USER_ID);

    expect(model.deleteMany).toHaveBeenCalledWith(
      expect.objectContaining({ userId: expect.any(Types.ObjectId) }),
    );
  });
});

// ── Groupement fonctionnel ─────────────────────────────────────────────────────

describe('NotificationService — groupement fonctionnel', () => {

  async function getGrouped(docs: any[]) {
    const { service } = makeService(
      { findResult: docs, countResult: docs.length },
      NO_CONFIG,
    );
    const result = await service.findnotifByUserId(USER_ID);
    return result.list;
  }

  it('[18] deux CRA le meme jour — 1 entree groupee (_count=2, _grouped=true)', async () => {
    const docs = [
      makeDoc({ type: 'CRA', createdAt: new Date('2026-04-05T10:00:00Z') }),
      makeDoc({ type: 'CRA', createdAt: new Date('2026-04-05T14:00:00Z') }),
    ];

    const list = await getGrouped(docs);

    expect(list).toHaveLength(1);
    expect(list[0]._count).toBe(2);
    expect(list[0]._grouped).toBe(true);
    expect(list[0]._ids).toHaveLength(2);
  });

  it('[19] CRA de deux jours differents — 2 entrees distinctes', async () => {
    const docs = [
      makeDoc({ type: 'CRA', createdAt: new Date('2026-04-05T10:00:00Z') }),
      makeDoc({ type: 'CRA', createdAt: new Date('2026-04-04T10:00:00Z') }),
    ];

    const list = await getGrouped(docs);

    expect(list).toHaveLength(2);
    list.forEach((entry) => expect(entry._count).toBe(1));
  });

  it('[20] type non groupable (User) — jamais fusionne meme le meme jour', async () => {
    const docs = [
      makeDoc({ type: 'User', createdAt: new Date('2026-04-05T10:00:00Z') }),
      makeDoc({ type: 'User', createdAt: new Date('2026-04-05T14:00:00Z') }),
    ];

    const list = await getGrouped(docs);

    expect(list).toHaveLength(2);
    list.forEach((entry) => expect(entry._grouped).toBe(false));
  });

  it('[21] titre groupe CRA — singulier/pluriel selon le count', async () => {
    const day = new Date('2026-04-05T10:00:00Z');
    const docs = [
      makeDoc({ type: 'CRA', createdAt: day }),
      makeDoc({ type: 'CRA', createdAt: day }),
      makeDoc({ type: 'CRA', createdAt: day }),
    ];

    const list = await getGrouped(docs);

    expect(list[0].title).toBe('3 consultants ont soumis leur CRA');
    expect(list[0].subtitle).toBe('3 CRA en attente de validation');
  });

  it('[22] titre groupe managementfees', async () => {
    const day = new Date('2026-04-05T10:00:00Z');
    const docs = [
      makeDoc({ type: 'managementfees', createdAt: day }),
      makeDoc({ type: 'managementfees', createdAt: day }),
    ];

    const list = await getGrouped(docs);

    expect(list[0].title).toBe('2 notes de frais cr\u00e9\u00e9es');
    expect(list[0].subtitle).toBe('2 NDF en attente de validation');
  });

  it('[23] titre groupe CompteRes', async () => {
    const day = new Date('2026-04-05T10:00:00Z');
    const docs = [
      makeDoc({ type: 'CompteRes', createdAt: day }),
      makeDoc({ type: 'CompteRes', createdAt: day }),
    ];

    const list = await getGrouped(docs);

    expect(list[0].title).toBe('2 comptes r\u00e9sultat mis \u00e0 jour');
    expect(list[0].subtitle).toBe('2 mises \u00e0 jour');
  });
});

// ── Schema / TTL ───────────────────────────────────────────────────────────────

describe('NotificationSchema — structure et TTL', () => {

  it('[24] le schema possede les champs du flat schema (pas de list[])', () => {
    const paths = NotificationSchema.paths;

    expect(paths).toHaveProperty('userId');
    expect(paths).toHaveProperty('type');
    expect(paths).toHaveProperty('title');
    expect(paths).toHaveProperty('isOpened');
    expect(paths).toHaveProperty('readAt');
    expect(paths).not.toHaveProperty('list');
  });

  it('[25] TTL index sur readAt — expireAfterSeconds = 30 jours', () => {
    const indexes: any[] = (NotificationSchema as any).indexes();

    const ttlIndex = indexes.find(
      ([fields]: [Record<string, any>, any]) => fields.readAt !== undefined,
    );

    expect(ttlIndex).toBeDefined();
    const [, options] = ttlIndex;
    expect(options.expireAfterSeconds).toBe(30 * 24 * 60 * 60);
    expect(options.partialFilterExpression).toEqual({ readAt: { $type: 'date' } });
  });
});
