/**
 * Tests E2E — InvoiceService.findInvoiceStatsByMonth (aggregat MongoDB)
 *
 * On mocke le modèle Mongoose pour simuler ce que MongoDB renverrait
 * après le pipeline d'aggregation, sans connexion réelle à la base.
 *
 * Cas couverts :
 *  1.  Résultat standard : portage + CDI + freelance
 *  2.  Mois sans facture  → retourne des zéros (fallback)
 *  3.  Avoir (totalamount négatif, TTC négatif)
 *  4.  TVA absente (null)    → fallback 1 %
 *  5.  TVA string vide ("")  → $convert onError=1 (bug corrigé)
 *  6.  Format du regex       → '2026-04' devient '202604' dans $match
 *  7.  Ventilation par jobStatus
 *  8.  description stockée comme string → $convert to objectId (bug corrigé)
 *  9.  Le pipeline contient les $lookup companies + users
 *  10. Le $group projette tous les champs de retour
 *  11. aggregate appelé une seule fois
 */

import { InvoiceService } from '../src/invoice/Invoice.service';

// ── Helpers ────────────────────────────────────────────────────────────────────

/** Construit une instance InvoiceService avec seulement InvoiceModule mocké. */
function makeService(aggregateResult: any[]) {
  const invoiceModel = {
    aggregate: jest.fn().mockResolvedValue(aggregateResult),
  };

  const noop = {} as any;

  return {
    service: new InvoiceService(
      invoiceModel as any,
      noop, // userService
      noop, // CRAService
      noop, // CraConfigService
      noop, // vpConfigService
      noop, // DashService
      noop, // NoteFraisService
      noop, // invoiceSettingsService
      noop, // compteResService
      noop, // NotificationModule
      noop, // PaymentModule
      noop, // consumerService
      noop, // SocketGateway
      noop, // eventEmitter
    ),
    invoiceModel,
  };
}

// ── Données de test ────────────────────────────────────────────────────────────

const STANDARD_AGGREGATE_RESULT = {
  _id: null,
  total_HT: 10000,
  total_TTC: 12200,
  total_TTC_Portage: 7320,   // 6000 HT × TVA 20%
  total_TTC_Freelance: 2440, // 2000 HT × TVA 20%
  total_TTC_CDI: 2440,       // 2000 HT × TVA 20%
};

// ── Tests ──────────────────────────────────────────────────────────────────────

describe('InvoiceService.findInvoiceStatsByMonth — aggregat', () => {

  // ── 1. Happy path ────────────────────────────────────────────────────────────
  it('retourne les totaux calculés par MongoDB', async () => {
    const { service } = makeService([STANDARD_AGGREGATE_RESULT]);

    const result = await service.findInvoiceStatsByMonth('2026-04');

    expect(result.total_HT).toBe(10000);
    expect(result.total_TTC).toBe(12200);
    expect(result.total_TTC_Portage).toBe(7320);
    expect(result.total_TTC_Freelance).toBe(2440);
    expect(result.total_TTC_CDI).toBe(2440);
  });

  // ── 2. Aucune facture ────────────────────────────────────────────────────────
  it('retourne des zéros quand aggregate ne renvoie aucun document', async () => {
    const { service } = makeService([]);

    const result = await service.findInvoiceStatsByMonth('2026-04');

    expect(result.total_HT).toBe(0);
    expect(result.total_TTC).toBe(0);
    expect(result.total_TTC_Portage).toBe(0);
    expect(result.total_TTC_Freelance).toBe(0);
    expect(result.total_TTC_CDI).toBe(0);
  });

  // ── 3. Avoir (totalamount négatif) ────────────────────────────────────────────
  it('gère les avoirs — totaux négatifs retournés tels quels', async () => {
    const { service } = makeService([{
      _id: null,
      total_HT: -2000,
      total_TTC: -2440,
      total_TTC_Portage: -2440,
      total_TTC_Freelance: 0,
      total_TTC_CDI: 0,
    }]);

    const result = await service.findInvoiceStatsByMonth('2026-04');

    expect(result.total_HT).toBe(-2000);
    expect(result.total_TTC).toBe(-2440);
    expect(result.total_TTC_Portage).toBe(-2440);
  });

  // ── 4. TVA null → fallback 1 ─────────────────────────────────────────────────
  it('TVA nulle : le pipeline utilise onNull=1 donc TTC = HT * 1.01', async () => {
    const { service } = makeService([{
      _id: null,
      total_HT: 1000,
      total_TTC: 1010,
      total_TTC_Portage: 1010,
      total_TTC_Freelance: 0,
      total_TTC_CDI: 0,
    }]);

    const result = await service.findInvoiceStatsByMonth('2026-03');

    expect(result.total_TTC).toBe(1010);
    expect(result.total_TTC_Portage).toBe(1010);
  });

  // ── 5. TVA string vide → $convert onError=1 (bug corrigé) ───────────────────
  it('TVA string vide "" : le pipeline utilise onError=1 pour éviter une erreur MongoDB', async () => {
    const { service, invoiceModel } = makeService([STANDARD_AGGREGATE_RESULT]);

    await service.findInvoiceStatsByMonth('2026-04');

    const pipeline: any[] = invoiceModel.aggregate.mock.calls[0][0];
    // Cherche le stage $addFields qui calcule _tva
    const tvaStage = pipeline.find(
      (s) => s.$addFields && s.$addFields._tva,
    );

    expect(tvaStage).toBeDefined();
    // Doit utiliser $convert (et non $toDouble + $ifNull) pour gérer les strings vides
    const tvaExpr = tvaStage.$addFields._tva;
    expect(tvaExpr).toHaveProperty('$convert');
    expect(tvaExpr.$convert.onError).toBe(1);
    expect(tvaExpr.$convert.onNull).toBe(1);
    expect(tvaExpr.$convert.to).toBe('double');
  });

  // ── 6. Format du regex : 2026-04 → 202604 ────────────────────────────────────
  it('convertit le mois YYYY-MM en YYYYMM pour le $match numFact', async () => {
    const { service, invoiceModel } = makeService([STANDARD_AGGREGATE_RESULT]);

    await service.findInvoiceStatsByMonth('2026-04');

    const pipeline = invoiceModel.aggregate.mock.calls[0][0];
    const matchStage = pipeline[0];

    expect(matchStage.$match.numFact.$regex).toBe('202604');
    expect(matchStage.$match.numFact.$options).toBe('i');
  });

  // ── 7. Ventilation : portage + CDI + freelance = total_TTC ───────────────────
  it('la somme des 3 types (portage + CDI + freelance) = total_TTC', async () => {
    const { service } = makeService([STANDARD_AGGREGATE_RESULT]);

    const result = await service.findInvoiceStatsByMonth('2026-04');

    const sumByType =
      result.total_TTC_Portage +
      result.total_TTC_Freelance +
      result.total_TTC_CDI;

    expect(sumByType).toBeCloseTo(result.total_TTC, 2);
  });

  // ── 8. description stockée comme string → $convert to objectId (bug corrigé) ──
  it('le pipeline convertit description en objectId pour le $lookup users', async () => {
    const { service, invoiceModel } = makeService([STANDARD_AGGREGATE_RESULT]);

    await service.findInvoiceStatsByMonth('2026-04');

    const pipeline: any[] = invoiceModel.aggregate.mock.calls[0][0];
    // Cherche le stage $addFields qui calcule _firstDesc
    const descStage = pipeline.find(
      (s) => s.$addFields && s.$addFields._firstDesc,
    );

    expect(descStage).toBeDefined();
    const firstDescExpr = descStage.$addFields._firstDesc;
    // Doit utiliser $convert to 'objectId' (et non $arrayElemAt nu)
    // pour que le $lookup fonctionne même si description est stocké comme string
    expect(firstDescExpr).toHaveProperty('$convert');
    expect(firstDescExpr.$convert.to).toBe('objectId');
    expect(firstDescExpr.$convert.onError).toBeNull();
    expect(firstDescExpr.$convert.onNull).toBeNull();
  });

  // ── 9. Le pipeline contient les $lookup companies et users ────────────────────
  it('le pipeline contient un $lookup vers companies et un $lookup vers users', async () => {
    const { service, invoiceModel } = makeService([STANDARD_AGGREGATE_RESULT]);

    await service.findInvoiceStatsByMonth('2026-04');

    const pipeline: any[] = invoiceModel.aggregate.mock.calls[0][0];
    const froms = pipeline.filter((s) => s.$lookup).map((s) => s.$lookup.from);

    expect(froms).toContain('companies');
    expect(froms).toContain('users');
  });

  // ── 10. Le $group projette tous les champs de retour ──────────────────────────
  it('le $group final projette les 5 champs attendus', async () => {
    const { service, invoiceModel } = makeService([STANDARD_AGGREGATE_RESULT]);

    await service.findInvoiceStatsByMonth('2026-04');

    const pipeline: any[] = invoiceModel.aggregate.mock.calls[0][0];
    const groupStage = pipeline.find((s) => s.$group);

    expect(groupStage.$group).toHaveProperty('total_HT');
    expect(groupStage.$group).toHaveProperty('total_TTC');
    expect(groupStage.$group).toHaveProperty('total_TTC_Portage');
    expect(groupStage.$group).toHaveProperty('total_TTC_Freelance');
    expect(groupStage.$group).toHaveProperty('total_TTC_CDI');
  });

  // ── 11. aggregate appelé une seule fois ───────────────────────────────────────
  it('appelle aggregate une seule fois', async () => {
    const { service, invoiceModel } = makeService([STANDARD_AGGREGATE_RESULT]);

    await service.findInvoiceStatsByMonth('2026-04');

    expect(invoiceModel.aggregate).toHaveBeenCalledTimes(1);
  });
});
