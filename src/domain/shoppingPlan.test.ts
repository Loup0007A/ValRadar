import { expect, it } from 'vitest';
import { auction, shop } from '@/test/builders';
import { buildCatalog } from './catalog';
import { planShopping, type ListEntry, type PlanOptions, type Receipt } from './shoppingPlan';

const NOW = Date.parse('2026-12-26T12:00:00Z');
const catalog = buildCatalog(
  [
    shop({ id: 'a', price: 10, remainingStock: 5, ownerName: 'Alice' }),
    shop({ id: 'b', price: 12, remainingStock: 10, ownerName: 'Bob' }),
    shop({ name: 'Sable', material: 'SAND', price: 2, ownerName: 'Alice' }),
    shop({ name: 'Sable', material: 'SAND', price: 3, ownerName: 'Bob' }),
  ],
  [],
  [],
);
const entry = (itemId: string, quantity: number, receipts: Receipt[] = []): ListEntry => ({
  itemId,
  name: itemId,
  quantity,
  maxPrice: null,
  receipts,
});
const cactus = (quantity: number, receipts?: Receipt[]) =>
  entry('cactus--cactus', quantity, receipts);
const sand = (quantity: number) => entry('sand--sable', quantity);
const plan = (entries: ListEntry[], options: Partial<PlanOptions> = {}) =>
  planShopping(entries, catalog, { strategy: 'cheapest', budget: null, now: NOW, ...options });

it('épuise le shop le moins cher avant de passer au suivant et regroupe par vendeur', () => {
  const { total, stops } = plan([cactus(8), sand(20)]);
  expect(total).toBe(5 * 10 + 3 * 12 + 20 * 2);
  expect(stops.map(({ owner, cost }) => [owner, cost])).toEqual([
    ['Alice', 90],
    ['Bob', 36],
  ]);
});

it('peut préférer un seul vendeur, même un peu plus cher', () => {
  const { stops } = plan([cactus(8), sand(20)], { strategy: 'fewest' });
  expect(stops.map(({ owner, cost }) => [owner, cost])).toEqual([['Bob', 8 * 12 + 20 * 3]]);
});

it('distingue ce qui manque en stock et ce qui dépasse le budget', () => {
  expect(plan([cactus(20)]).statuses[0]).toMatchObject({ planned: 15, unavailable: 5 });
  const { statuses, total } = plan([cactus(8), sand(20)], { budget: 60 });
  expect(statuses[0]).toMatchObject({ planned: 5, overBudget: 3, unavailable: 0 });
  expect(statuses[1]).toMatchObject({ planned: 5, overBudget: 15 });
  expect(total).toBe(60);
});

it('déduit les achats cochés, et leur stock tant que le relevé est en retard', () => {
  const receipt = { offerId: 'a', owner: 'Alice', quantity: 5, cost: 50, at: NOW - 60_000 };
  const recent = plan([cactus(8, [receipt])]);
  expect(recent.spent).toBe(50);
  expect(recent.stops.map(({ owner }) => owner)).toEqual(['Bob']);

  const old = plan([cactus(8, [{ ...receipt, at: NOW - 3_600_000 }])]);
  expect(old.stops.map(({ owner }) => owner)).toEqual(['Alice']);
});

it("n'achète un lot de l'hôtel des ventes qu'en entier", () => {
  const lots = buildCatalog([], [], [auction({ amount: 10, unitPrice: 5 })]);
  const id = lots.items[0]?.id ?? '';
  const options: PlanOptions = { strategy: 'cheapest', budget: null, now: NOW };
  expect(planShopping([entry(id, 12)], lots, options).statuses[0]).toMatchObject({ planned: 10 });
  expect(planShopping([entry(id, 4)], lots, options).statuses[0]).toMatchObject({ planned: 0 });
});

it('garde les objets disparus dans la liste', () => {
  expect(plan([entry('stick--baton', 3)]).statuses[0]).toMatchObject({
    item: null,
    unavailable: 3,
  });
});

it("attend une baisse plutôt que de dépasser le prix maximum d'un objet", () => {
  const capped = { ...cactus(8), maxPrice: 11 };
  expect(plan([capped])).toMatchObject({
    total: 50,
    statuses: [{ planned: 5, tooExpensive: 3, unavailable: 0, lowestPrice: 10 }],
  });
  expect(plan([{ ...cactus(20), maxPrice: 11 }]).statuses[0]).toMatchObject({
    tooExpensive: 10,
    unavailable: 5,
  });
});
