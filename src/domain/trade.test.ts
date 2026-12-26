import { expect, it } from 'vitest';
import { shop, shopPrice } from '@/test/builders';
import { buildCatalog } from './catalog';
import { findShortages, topSelling } from './trade';

const { items } = buildCatalog(
  [
    shop({ remainingStock: 0 }),
    shop({ name: 'Sable', material: 'SAND', price: 200, remainingStock: 30 }),
    shop({ name: 'Roche', material: 'STONE', price: 60, remainingStock: 3000 }),
  ],
  [
    shopPrice('cactus:a', [], { median7d: 12, sales7d: 9, volume7d: 70 }),
    shopPrice('sand:a', [200], { median7d: 200, sales7d: 5, volume7d: 70 }),
    shopPrice('stone:a', [60], { median7d: 60, sales7d: 5, volume7d: 70 }),
  ],
  [],
);

it('classe les objets par argent échangé', () => {
  expect(topSelling(items, 2).map(({ name }) => name)).toEqual(['Sable', 'Roche']);
});

it('repère les objets demandés dont les shops se vident, ruptures comprises', () => {
  expect(findShortages(items).map(({ item, daysLeft }) => [item.name, daysLeft])).toEqual([
    ['Sable', 3],
    ['Cactus', 0],
  ]);
});

it('ne prend pas les rachats par un shop pour une demande', () => {
  const bought = buildCatalog(
    [shop({ type: 'buy', price: 7500 })],
    [shopPrice('cactus:a', [7500], { median7d: 7500, sales7d: 9, volume7d: 392 })],
    [],
  );
  expect(findShortages(bought.items)).toEqual([]);
});
