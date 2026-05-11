# Documentation des tests — Cooptalite Back-End

Dernière mise à jour : 2026-04-05

## Comment lancer les tests

```bash
# Tests unitaires (src/**/*.spec.ts)
npm test
npx jest --no-coverage --verbose

# Tests E2E (test/**/*.e2e-spec.ts)
npm run test:e2e
npx jest --config test/jest-e2e.json --no-coverage --verbose

# Un fichier spécifique
npx jest cra.service --no-coverage --verbose
npx jest invoice-stats-aggregate --no-coverage --verbose
```

---

## Tests unitaires (`src/`)

### `src/app.controller.spec.ts`
**Fichier testé :** `src/app.controller.ts`

| # | Nom | Ce qu'il vérifie |
|---|-----|-----------------|
| 1 | returns the uploaded file metadata | Le contrôleur principal retourne les métadonnées d'un fichier uploadé |

---

### `src/CRA/cra.service.spec.ts`
**Fichier testé :** `src/CRA/cra.service.ts` — méthode `findAllCRAByFilter`

**Contexte :** Tests du filtre CRA et de la pagination serveur. Aucune connexion DB — le modèle Mongoose est mocké.

| # | Groupe | Nom | Ce qu'il vérifie |
|---|--------|-----|-----------------|
| 1 | Filtres | returns { data, total } shape | La réponse a toujours la forme `{ data, total }` |
| 2 | Filtres | filters signed CRA rows when statusClinet contains signed | Le filtre `signed` isole correctement les CRA signés |
| 3 | Filtres | maps waitingForSignature to sent and received | `waitingForSignature` mappe sur les statuts client corrects |
| 4 | Filtres | maps notSigned to empty clientStatus values | `notSigned` mappe sur les cas frontend "non trouvés" |
| 5 | Filtres | combines statusClinet with the existing CRA status filter | Les deux filtres (status + statusClient) s'appliquent ensemble |
| 6 | Pagination | total reflects the full unsliced count | `total` compte tous les résultats avant découpe |
| 7 | Pagination | returns first page with correct slice | Page 1 retourne les N premiers éléments |
| 8 | Pagination | returns second page with correct slice | Page 2 retourne la bonne tranche |
| 9 | Pagination | returns partial last page | Dernière page retourne ce qui reste (partielle) |
| 10 | Pagination | returns empty data for page beyond total | Page hors range retourne `data: []` |
| 11 | Pagination | returns all results when limit is 0 | `limit=0` désactive la pagination |
| 12 | Pagination | returns all results when limit and page are omitted | Sans paramètres, tout est retourné |
| 13 | Pagination | total is unchanged regardless of page requested | `total` ne change pas d'une page à l'autre |
| 14 | Pagination | applies filters before paginating | Le `total` reflète le count filtré, pas le count brut |
| 15 | Pagination | page 1 limit 1 returns only the first sorted entry | Tri + pagination combinés |

---

### `src/CRA/cra.performance.spec.ts`
**Fichier testé :** `src/CRA/cra.service.ts` — méthode `findAllCRAByFilter`

**Contexte :** Mesure des temps de réponse sur différents volumes. Chaque test a un seuil en ms — il échoue si dépassé.

| Volume | Seuil | Tests |
|--------|-------|-------|
| 50 CRA (petit) | 200 ms | Sans pagination, page 1, dernière page, filtre + pagination |
| 100 CRA (moyen) | 400 ms | Sans pagination, page 1, page du milieu, limit=25 |
| 200 CRA (grand) | 800 ms | Sans pagination, page 1, dernière page, filtre consultant, comparaison paginé vs non-paginé |

---

### `src/CRA/cra.before-after.spec.ts`
**Fichier testé :** `src/CRA/cra.service.ts`

**Contexte :** Comparaison de l'approche AVANT (tout retourner, pagination côté client) vs APRÈS (pagination serveur). Affiche un tableau récapitulatif dans la console avec les gains mesurés.

| Volume | Tests |
|--------|-------|
| 50 CRA | AVANT vs APRÈS |
| 100 CRA | AVANT vs APRÈS |
| 200 CRA | AVANT vs APRÈS |
| 500 CRA | AVANT vs APRÈS |

---

### `src/cagnotte/cagnotte.service.spec.ts`
**Fichier testé :** `src/cagnotte/cagnotte.service.ts`

| # | Nom | Ce qu'il vérifie |
|---|-----|-----------------|
| 1 | builds admin KPI data from an aggregated monthly result set | Les KPI admin sont correctement construits depuis un résultat d'aggregation mensuel |
| 2 | rejects invalid months for admin KPI requests | Les mois invalides sont rejetés avec une erreur |

---

## Tests E2E (`test/`)

### `test/invoice-stats-aggregate.e2e-spec.ts`
**Fichier testé :** `src/invoice/Invoice.service.ts` — méthode `findInvoiceStatsByMonth`

**Contexte :** Tests de l'aggregat MongoDB qui remplace `findInvoiceByMonth` dans `AddCompResDash`. Au lieu de charger tous les documents Invoice en mémoire, un pipeline `$lookup` + `$group` calcule directement les totaux HT/TTC côté MongoDB. Le modèle Mongoose est mocké — aucune connexion DB.

**Pourquoi ce changement :** `findInvoiceByMonth` chargeait tous les documents complets avec populate. Avec l'aggregat, MongoDB retourne un seul objet avec 5 totaux.

| # | Nom | Ce qu'il vérifie |
|---|-----|-----------------|
| 1 | retourne les totaux calculés par MongoDB | Happy path : `total_HT`, `total_TTC` et les 3 ventilations sont retournés correctement |
| 2 | retourne des zéros quand aggregate ne renvoie aucun document | Fallback : si aucune facture ce mois, tous les totaux valent 0 |
| 3 | convertit le mois YYYY-MM en YYYYMM pour le $match numFact | `'2026-04'` devient `'202604'` dans le `$match` (format numFact) |
| 4 | gère les avoirs — totaux négatifs retournés tels quels | Les avoirs (montants négatifs) ne provoquent pas d'erreur |
| 5 | fonctionne même si la TVA est nulle (fallback géré dans le pipeline) | TVA absente → fallback 1 % défini dans le `$ifNull` du pipeline |
| 6 | la somme des 3 types (portage + CDI + freelance) = total_TTC | Cohérence : ventilation par jobStatus somme au total général |
| 7 | le pipeline contient un $lookup vers companies et un $lookup vers users | Structure du pipeline : les 2 lookups nécessaires sont présents |
| 8 | le $group final projette tous les champs de retour | Le `$group` final expose bien les 5 champs attendus |
| 9 | appelle aggregate une seule fois | Pas d'appels multiples — un seul aller-retour MongoDB |

---

## État global

```
Test Suites : 5 passed
Tests        : 39 passed (unitaires) + 9 passed (E2E) = 48 total
```

---

## Conventions

- **Mocks** : les dépendances externes (Mongoose, services NestJS) sont toujours mockées. Aucun test ne touche une vraie base de données.
- **Nouveaux tests** : pour chaque nouvelle méthode métier ou optimisation, un fichier `.e2e-spec.ts` est créé dans `test/` avec le pattern `sujet-action.e2e-spec.ts`.
- **Nommage** : les descriptions de tests sont en français pour rester lisibles par toute l'équipe.
