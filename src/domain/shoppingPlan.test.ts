import { expect, it } from 'vitest';
import { shop } from '@/test/builders';
import { buildCatalog } from './catalog';
import { planShopping } from './shoppingPlan';

const catalog = buildCatalog(
  [
    shop({ price: 10, remainingStock: 5, ownerName: 'Alice' }),
    shop({ price: 12, remainingStock: 10, ownerName: 'Bob' }),
    shop({ name: 'Sable', material: 'SAND', price: 2, ownerName: 'Alice' }),
  ],
  [],
  [],
);

it('épuise le shop le moins cher avant de passer au suivant et regroupe par vendeur', () => {
  const plan = planShopping(
    [
      { itemId: 'cactus--cactus', name: 'Cactus', quantity: 8 },
      { itemId: 'sand--sable', name: 'Sable', quantity: 20 },
    ],
    catalog,
  );
  expect(plan.total).toBe(5 * 10 + 3 * 12 + 20 * 2);
  expect(plan.stops.map(({ owner, cost }) => [owner, cost])).toEqual([
    ['Alice', 90],
    ['Bob', 36],
  ]);
  expect(plan.missing).toEqual([]);
});

it('indique ce qui manque, objets disparus compris', () => {
  const cactus = { itemId: 'cactus--cactus', name: 'Cactus', quantity: 20 };
  const gone = { itemId: 'stick--baton', name: 'Bâton', quantity: 3 };
  expect(planShopping([cactus, gone], catalog).missing).toEqual([
    { entry: cactus, quantity: 5 },
    { entry: gone, quantity: 3 },
  ]);
});
