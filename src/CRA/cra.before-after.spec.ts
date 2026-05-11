/**
 * ─────────────────────────────────────────────────────────────────────────────
 * CRA — Comparaison AVANT / APRÈS pagination serveur
 *
 * AVANT : le backend renvoyait tout le tableau, le frontend faisait
 *         paginateArray(allCra, rowsPerPage, currentPage) côté client.
 *
 * APRÈS : le backend tranche lui-même et renvoie { data, total }.
 *
 * Ce fichier mesure les deux approches sur les mêmes jeux de données
 * et affiche un tableau récapitulatif avec le gain obtenu.
 *
 * Exécution :
 *   npx jest cra.before-after --no-coverage --verbose
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { Types } from 'mongoose';
import { CRAService } from './cra.service';

// ── paginateArray : copie exacte de l'ancienne logique frontend ──────────────
const paginateArray = (array: any[], perPage: number, page: number) =>
  array.slice((page - 1) * perPage, page * perPage);

// ─────────────────────────────────────────────────────────────────────────────

describe('CRAService — AVANT vs APRÈS pagination serveur', () => {
  let service: CRAService;
  let craModel: { find: jest.Mock };
  let userService: { findUsersMembers: jest.Mock };
  let bcService: { findBCByFilters: jest.Mock };

  // ── factories ───────────────────────────────────────────────────────────────

  const createUser = (i: number) => {
    const user = new Types.ObjectId() as any;
    user.profileData = { header: { username: `User${String(i).padStart(4, '0')}` } };
    user.dateOfStart  = '2020-01-01';
    user.dateOfEnd    = '';
    user.client       = { name: 'Acme' };
    user.jobStatus    = 'mission';
    return user;
  };

  const createCra = (user: any) => ({
    _id:            new Types.ObjectId(),
    userId:         { _id: user._id, profileData: user.profileData, client: user.client, offer: null },
    date:           '2026-03',
    status:         'validated',
    listOfActivity: [],
    invoice:        null,
  });

  const setup = (count: number) => {
    const users = Array.from({ length: count }, (_, i) => createUser(i));
    const cras  = users.map((u) => createCra(u));
    craModel.find.mockReturnValue({
      populate: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue(cras),
      }),
    });
    userService.findUsersMembers.mockResolvedValue(users);
    return { users, cras };
  };

  // ── scénarios ───────────────────────────────────────────────────────────────

  const SCENARIOS = [
    { label: '50 CRA',   count: 50  },
    { label: '100 CRA',  count: 100 },
    { label: '200 CRA',  count: 200 },
    { label: '500 CRA',  count: 500 },
  ];

  const PAGE       = 1;
  const LIMIT      = 10;
  const ITERATIONS = 5; // moyenne sur N appels pour stabiliser la mesure

  const baseFilter = (extra: Record<string, any> = {}) => ({
    consultant:   '',
    month:        '2026-03',
    company:      [],
    invoice:      [],
    status:       [],
    statusClinet: [],
    type:         [],
    ...extra,
  });

  // ── résultats collectés ─────────────────────────────────────────────────────

  const summary: Array<{
    label:   string;
    count:   number;
    avant:   number;
    apres:   number;
    gain:    number;
    gainPct: number;
  }> = [];

  // ── setup / teardown ────────────────────────────────────────────────────────

  beforeEach(() => {
    craModel    = { find: jest.fn() };
    userService = { findUsersMembers: jest.fn() };
    bcService   = { findBCByFilters: jest.fn().mockResolvedValue([]) };

    service = new CRAService(
      craModel as any, {} as any, {} as any,
      userService as any, {} as any, {} as any,
      {} as any, {} as any, {} as any, {} as any,
      bcService as any,
      {} as any, // EventEmitter2
    );
  });

  afterAll(() => {
    const line  = '═'.repeat(72);
    const line2 = '─'.repeat(72);

    console.log('\n' + line);
    console.log('  AVANT / APRÈS — pagination serveur CRA');
    console.log('  (moyenne sur ' + ITERATIONS + ' itérations, page 1, limit ' + LIMIT + ')');
    console.log(line);
    console.log(
      `  ${'Jeu de données'.padEnd(12)} ${'AVANT (ms)'.padStart(10)} ${'APRÈS (ms)'.padStart(10)} ${'Gain (ms)'.padStart(10)} ${'Gain (%)'.padStart(10)}`,
    );
    console.log(line2);

    for (const r of summary) {
      const bar = '█'.repeat(Math.min(20, Math.round(r.gainPct / 5)));
      console.log(
        `  ${r.label.padEnd(12)} ${String(r.avant).padStart(10)} ${String(r.apres).padStart(10)} ${String(r.gain).padStart(10)} ${(r.gainPct.toFixed(1) + '%').padStart(9)}  ${bar}`,
      );
    }

    console.log(line2);
    console.log('  Note : les deux approches traitent le même volume en mémoire');
    console.log('  (join users×CRA). Le gain vient du volume de données transmis');
    console.log('  au frontend et de la suppression de paginateArray côté client.');
    console.log(line + '\n');
  });

  // ── tests par scénario ──────────────────────────────────────────────────────

  for (const { label, count } of SCENARIOS) {
    describe(label, () => {

      it(`mesure AVANT (tout retourner + paginateArray client) sur ${count} CRA`, async () => {
        let totalMs = 0;
        let resultLen = 0;

        for (let iter = 0; iter < ITERATIONS; iter++) {
          setup(count);

          // ─── AVANT : backend renvoie tout (limit=0), frontend tranche ─────
          const t0     = Date.now();
          const result = await service.findAllCRAByFilter(baseFilter()); // pas de page/limit
          const allCra = result.data;                                     // tableau complet
          const page   = paginateArray(allCra, LIMIT, PAGE);             // tranche client
          totalMs  += Date.now() - t0;
          resultLen = page.length;
        }

        const avg = Math.round(totalMs / ITERATIONS);
        console.log(`  [AVANT] ${label.padEnd(8)} → ${avg}ms  (page: ${resultLen} lignes, total: ${count})`);

        // On stocke pour le tableau récap (clé temporaire)
        (summary as any).__avant__ = (summary as any).__avant__ ?? {};
        (summary as any).__avant__[label] = avg;

        expect(resultLen).toBe(Math.min(LIMIT, count));
      });

      it(`mesure APRÈS (pagination serveur) sur ${count} CRA`, async () => {
        let totalMs = 0;
        let resultLen = 0;
        let resultTotal = 0;

        for (let iter = 0; iter < ITERATIONS; iter++) {
          setup(count);

          // ─── APRÈS : backend tranche, frontend affiche directement ────────
          const t0     = Date.now();
          const result = await service.findAllCRAByFilter(baseFilter({ page: PAGE, limit: LIMIT }));
          totalMs    += Date.now() - t0;
          resultLen   = result.data.length;
          resultTotal = result.total;
        }

        const avg   = Math.round(totalMs / ITERATIONS);
        const avant = (summary as any).__avant__?.[label] ?? 0;
        const gain  = Math.max(0, avant - avg);
        const pct   = avant > 0 ? (gain / avant) * 100 : 0;

        console.log(`  [APRÈS] ${label.padEnd(8)} → ${avg}ms  (page: ${resultLen} lignes, total: ${resultTotal})`);

        summary.push({ label, count, avant, apres: avg, gain, gainPct: pct });

        expect(resultLen).toBe(Math.min(LIMIT, count));
        expect(resultTotal).toBe(count);
      });

    });
  }
});
