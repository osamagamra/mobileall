/**
 * ─────────────────────────────────────────────────────────────────────────────
 * CRA Performance Tests — mesure du temps de réponse de findAllCRAByFilter
 *
 * Exécution :
 *   npx jest cra.performance --no-coverage --verbose
 *
 * Lecture des résultats :
 *   Chaque test affiche dans la console :
 *     ⏱  [scénario] → Xms  (total: N, page: P/Q)
 *   Le tableau récapitulatif en fin de suite compare tous les scénarios.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { Types } from 'mongoose';
import { CRAService } from './cra.service';

// ── seuils d'alerte (ms) ─────────────────────────────────────────────────────
const THRESHOLD_MS = {
  small:  200,   //  50 CRA
  medium: 400,   // 200 CRA
  large:  800,   // 500 CRA
};

// ── résultats collectés pour le tableau récap ─────────────────────────────────
const results: Array<{
  scenario: string;
  count: number;
  mode: string;
  ms: number;
  returned: number;
  total: number;
}> = [];

// ─────────────────────────────────────────────────────────────────────────────

describe('CRAService — Performance (temps de réponse)', () => {
  let service: CRAService;
  let craModel: { find: jest.Mock };
  let userService: { findUsersMembers: jest.Mock };
  let bcService: { findBCByFilters: jest.Mock };

  // ── factory helpers ─────────────────────────────────────────────────────────

  const createUser = (i: number, company = 'Acme', status?: string) => {
    const user = new Types.ObjectId() as any;
    user.profileData = { header: { username: `User${String(i).padStart(4, '0')}` } };
    user.dateOfStart  = '2020-01-01';
    user.dateOfEnd    = '';
    user.client       = { name: company };
    user.jobStatus    = status ?? 'mission';
    return user;
  };

  const createCra = (user: any, overrides: Record<string, any> = {}) => ({
    _id:            new Types.ObjectId(),
    userId:         { _id: user._id, profileData: user.profileData, client: user.client, offer: null },
    date:           '2026-03',
    status:         'validated',
    listOfActivity: [],
    invoice:        null,
    ...overrides,
  });

  const setup = (users: any[]) => {
    const cras = users.map((u) => createCra(u));
    craModel.find.mockReturnValue({
      populate: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue(cras),
      }),
    });
    userService.findUsersMembers.mockResolvedValue(users);
  };

  // ── timed helper ────────────────────────────────────────────────────────────

  const timed = async (
    label: string,
    count: number,
    mode: string,
    fn: () => Promise<any>,
  ) => {
    const start  = Date.now();
    const result = await fn();
    const ms     = Date.now() - start;
    const ret    = result?.data?.length ?? 0;
    const tot    = result?.total ?? 0;

    results.push({ scenario: label, count, mode, ms, returned: ret, total: tot });
    console.log(`  ⏱  ${label.padEnd(50)} → ${String(ms).padStart(4)}ms  (retourné: ${ret}, total: ${tot})`);
    return { result, ms };
  };

  const baseFilter = (overrides: Record<string, any> = {}) => ({
    consultant:   '',
    month:        '2026-03',
    company:      [],
    invoice:      [],
    status:       [],
    statusClinet: [],
    type:         [],
    ...overrides,
  });

  // ── setup / teardown ────────────────────────────────────────────────────────

  beforeEach(() => {
    craModel     = { find: jest.fn() };
    userService  = { findUsersMembers: jest.fn() };
    bcService    = { findBCByFilters: jest.fn().mockResolvedValue([]) };

    service = new CRAService(
      craModel as any, {} as any, {} as any,
      userService as any, {} as any, {} as any,
      {} as any, {} as any, {} as any, {} as any,
      bcService as any,
      {} as any, // EventEmitter2
    );
  });

  afterAll(() => {
    // ── tableau récapitulatif ─────────────────────────────────────────────────
    const col = (s: string, w: number) => s.padEnd(w).slice(0, w);
    const line = '─'.repeat(80);

    console.log('\n' + line);
    console.log('  RÉCAPITULATIF DES PERFORMANCES CRA');
    console.log(line);
    console.log(
      `  ${col('Scénario', 42)} ${col('Mode', 12)} ${col('Jeu', 6)} ${col('ms', 6)} ${col('Statut', 8)}`,
    );
    console.log(line);

    for (const r of results) {
      let threshold = THRESHOLD_MS.small;
      if (r.count >= 500) threshold = THRESHOLD_MS.large;
      else if (r.count >= 200) threshold = THRESHOLD_MS.medium;

      const ok     = r.ms <= threshold;
      const status = ok ? '✅ OK' : `❌ >${threshold}ms`;
      console.log(
        `  ${col(r.scenario, 42)} ${col(r.mode, 12)} ${col(String(r.count), 6)} ${col(String(r.ms) + 'ms', 6)} ${status}`,
      );
    }
    console.log(line + '\n');
  });

  // ══════════════════════════════════════════════════════════════════════════
  // 1. PETIT JEU — 50 CRA
  // ══════════════════════════════════════════════════════════════════════════

  describe('50 CRA', () => {
    const COUNT = 50;

    it('sans pagination (limit=0) retourne tout en < 200ms', async () => {
      setup(Array.from({ length: COUNT }, (_, i) => createUser(i)));
      const { ms } = await timed('50 CRA — sans pagination', COUNT, 'limit=0',
        () => service.findAllCRAByFilter(baseFilter()),
      );
      expect(ms).toBeLessThan(THRESHOLD_MS.small);
    });

    it('page 1/5 (limit=10) retourne 10 lignes en < 200ms', async () => {
      setup(Array.from({ length: COUNT }, (_, i) => createUser(i)));
      const { result, ms } = await timed('50 CRA — page 1/5 (limit 10)', COUNT, 'paginé',
        () => service.findAllCRAByFilter(baseFilter({ page: 1, limit: 10 })),
      );
      expect(result.data).toHaveLength(10);
      expect(result.total).toBe(COUNT);
      expect(ms).toBeLessThan(THRESHOLD_MS.small);
    });

    it('page 5/5 (dernière page) retourne 10 lignes en < 200ms', async () => {
      setup(Array.from({ length: COUNT }, (_, i) => createUser(i)));
      const { result, ms } = await timed('50 CRA — page 5/5 (dernière)', COUNT, 'paginé',
        () => service.findAllCRAByFilter(baseFilter({ page: 5, limit: 10 })),
      );
      expect(result.data).toHaveLength(10);
      expect(ms).toBeLessThan(THRESHOLD_MS.small);
    });

    it('filtre par statut validated puis pagine — total correct en < 200ms', async () => {
      const users = [
        ...Array.from({ length: 30 }, (_, i) => createUser(i)),
        ...Array.from({ length: 20 }, (_, i) => createUser(100 + i)),
      ];
      const cras = [
        ...users.slice(0, 30).map((u) => createCra(u, { status: 'validated' })),
        ...users.slice(30).map((u)  => createCra(u, { status: 'waitingtoactivate' })),
      ];
      craModel.find.mockReturnValue({
        populate: jest.fn().mockReturnValue({ lean: jest.fn().mockResolvedValue(cras) }),
      });
      userService.findUsersMembers.mockResolvedValue(users);

      const { result, ms } = await timed('50 CRA — filtre validated + page 1', COUNT, 'filtré+paginé',
        () => service.findAllCRAByFilter(baseFilter({ status: ['validated'], page: 1, limit: 10 })),
      );
      expect(result.total).toBe(30);
      expect(result.data).toHaveLength(10);
      expect(ms).toBeLessThan(THRESHOLD_MS.small);
    });
  });

  // ══════════════════════════════════════════════════════════════════════════
  // 2. JEU MOYEN — 200 CRA
  // ══════════════════════════════════════════════════════════════════════════

  describe('200 CRA', () => {
    const COUNT = 200;

    it('sans pagination retourne tout en < 400ms', async () => {
      setup(Array.from({ length: COUNT }, (_, i) => createUser(i)));
      const { ms } = await timed('200 CRA — sans pagination', COUNT, 'limit=0',
        () => service.findAllCRAByFilter(baseFilter()),
      );
      expect(ms).toBeLessThan(THRESHOLD_MS.medium);
    });

    it('page 1/20 (limit=10) en < 400ms', async () => {
      setup(Array.from({ length: COUNT }, (_, i) => createUser(i)));
      const { result, ms } = await timed('200 CRA — page 1/20 (limit 10)', COUNT, 'paginé',
        () => service.findAllCRAByFilter(baseFilter({ page: 1, limit: 10 })),
      );
      expect(result.total).toBe(COUNT);
      expect(result.data).toHaveLength(10);
      expect(ms).toBeLessThan(THRESHOLD_MS.medium);
    });

    it('page 10/20 (milieu) en < 400ms', async () => {
      setup(Array.from({ length: COUNT }, (_, i) => createUser(i)));
      const { result, ms } = await timed('200 CRA — page 10/20 (milieu)', COUNT, 'paginé',
        () => service.findAllCRAByFilter(baseFilter({ page: 10, limit: 10 })),
      );
      expect(result.data).toHaveLength(10);
      expect(ms).toBeLessThan(THRESHOLD_MS.medium);
    });

    it('limit=25 → page 1 retourne 25 lignes en < 400ms', async () => {
      setup(Array.from({ length: COUNT }, (_, i) => createUser(i)));
      const { result, ms } = await timed('200 CRA — page 1 limit 25', COUNT, 'paginé',
        () => service.findAllCRAByFilter(baseFilter({ page: 1, limit: 25 })),
      );
      expect(result.data).toHaveLength(25);
      expect(ms).toBeLessThan(THRESHOLD_MS.medium);
    });
  });

  // ══════════════════════════════════════════════════════════════════════════
  // 3. GRAND JEU — 500 CRA
  // ══════════════════════════════════════════════════════════════════════════

  describe('500 CRA', () => {
    const COUNT = 500;

    it('sans pagination retourne tout en < 800ms', async () => {
      setup(Array.from({ length: COUNT }, (_, i) => createUser(i)));
      const { ms } = await timed('500 CRA — sans pagination', COUNT, 'limit=0',
        () => service.findAllCRAByFilter(baseFilter()),
      );
      expect(ms).toBeLessThan(THRESHOLD_MS.large);
    });

    it('page 1/50 (limit=10) en < 800ms', async () => {
      setup(Array.from({ length: COUNT }, (_, i) => createUser(i)));
      const { result, ms } = await timed('500 CRA — page 1/50 (limit 10)', COUNT, 'paginé',
        () => service.findAllCRAByFilter(baseFilter({ page: 1, limit: 10 })),
      );
      expect(result.total).toBe(COUNT);
      expect(result.data).toHaveLength(10);
      expect(ms).toBeLessThan(THRESHOLD_MS.large);
    });

    it('page 50/50 (dernière page) en < 800ms', async () => {
      setup(Array.from({ length: COUNT }, (_, i) => createUser(i)));
      const { result, ms } = await timed('500 CRA — page 50/50 (dernière)', COUNT, 'paginé',
        () => service.findAllCRAByFilter(baseFilter({ page: 50, limit: 10 })),
      );
      expect(result.data).toHaveLength(10);
      expect(ms).toBeLessThan(THRESHOLD_MS.large);
    });

    it('filtre par consultant + pagination en < 800ms', async () => {
      const users = Array.from({ length: COUNT }, (_, i) => createUser(i));
      // 50 consultants dont le nom contient "Alice"
      users.slice(0, 50).forEach((u) => {
        u.profileData.header.username = `Alice${String(u.profileData.header.username).slice(-4)}`;
      });
      setup(users);

      const { result, ms } = await timed('500 CRA — filtre consultant + page 1', COUNT, 'filtré+paginé',
        () => service.findAllCRAByFilter(baseFilter({ consultant: 'Alice', page: 1, limit: 10 })),
      );
      expect(result.total).toBe(50);
      expect(result.data).toHaveLength(10);
      expect(ms).toBeLessThan(THRESHOLD_MS.large);
    });
  });

  // ══════════════════════════════════════════════════════════════════════════
  // 4. COMPARAISON paginé vs non-paginé sur 200 CRA
  // ══════════════════════════════════════════════════════════════════════════

  describe('comparaison paginé vs non-paginé', () => {
    const COUNT = 200;

    it('paginé ne doit pas être plus lent que non-paginé + 50ms', async () => {
      setup(Array.from({ length: COUNT }, (_, i) => createUser(i)));
      const { ms: msAll }  = await timed('200 CRA — non-paginé', COUNT, 'limit=0',
        () => service.findAllCRAByFilter(baseFilter()),
      );

      setup(Array.from({ length: COUNT }, (_, i) => createUser(i)));
      const { ms: msPage } = await timed('200 CRA — paginé (page 1 limit 10)', COUNT, 'paginé',
        () => service.findAllCRAByFilter(baseFilter({ page: 1, limit: 10 })),
      );

      console.log(`\n  📊 Gain pagination : non-paginé=${msAll}ms  paginé=${msPage}ms  delta=${msAll - msPage}ms`);
      // La pagination ne doit pas introduire de surcharge significative
      expect(msPage).toBeLessThan(msAll + 50);
    });
  });
});
