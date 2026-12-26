import { expect, it } from 'vitest';
import { shop, shopPrice } from '@/test/builders';
import { buildCatalog } from './catalog';
import { forecastSlot, recommendStock } from './chest';
import { describeShape } from './playerShape';
import { placeBlips } from './radar';
import { orderStops } from './route';
import { planShopping } from './shoppingPlan';
import { layoutTreemap } from './treemap';
import { decodeBuild, encodeBuild, rotate, toCell, toIndex } from './workshop';

it('visite les shops dans un ordre qui évite les allers-retours', () => {
  const names = ['Loin', 'Près', 'Milieu'];
  const catalog = buildCatalog(
    [300, 100, 200].map((x, index) =>
      shop({ x, z: 0, ownerName: names[index] ?? '', name: `Objet ${index}` }),
    ),
    [],
    [],
  );
  const entries = catalog.items.map(({ id, name }) => ({ itemId: id, name, quantity: 1 }));
  const order = orderStops(planShopping(entries, catalog).stops).map(({ owner }) => owner);
  expect(order).toEqual(['Près', 'Milieu', 'Loin']);
});

it('remplit tout le mur, en surfaces proportionnelles', () => {
  const tiles = layoutTreemap([6, 6, 4, 3, 2, 2, 1, 0], (value) => value, 1.5);
  expect(tiles).toHaveLength(7);
  for (const { value, width, height } of tiles) expect(width * height).toBeCloseTo(value / 24);
  for (const { x, y, width, height } of tiles) {
    expect(x + width).toBeLessThanOrEqual(1.0001);
    expect(y + height).toBeLessThanOrEqual(1.0001);
  }
});

const { items } = buildCatalog(
  [
    shop({ price: 10, remainingStock: 5 }),
    shop({ name: 'Sable', material: 'SAND', price: 4, remainingStock: 5000 }),
  ],
  [
    shopPrice('cactus:a', [10], { median7d: 10, sales7d: 9, volume7d: 70 }),
    shopPrice('sand:a', [4], { median7d: 4, sales7d: 9, volume7d: 700 }),
  ],
  [],
);
const itemNamed = (name: string) => {
  const item = items.find((candidate) => candidate.name === name);
  if (!item) throw new Error(`${name} introuvable`);
  return item;
};

it('rapproche du centre du radar ce qui va manquer', () => {
  const distances = new Map(
    placeBlips(items).map(({ item, x, y }) => [item.name, Math.hypot(x, y)]),
  );
  expect(distances.get('Cactus')).toBeLessThan(distances.get('Sable') ?? 0);
});

it('estime un revenu qui baisse avec la concurrence et le prix', () => {
  const cactus = itemNamed('Cactus');
  expect(forecastSlot(cactus, 9)).toMatchObject({ units: 70, income: 630, rivals: 0 });
  expect(forecastSlot(cactus, 10)).toMatchObject({ units: 35, rivals: 1 });
  expect(forecastSlot(cactus, 25).income).toBe(0);
  expect(recommendStock(items, 1)[0]).toMatchObject({ item: { name: 'Sable' }, price: 3.92 });
});

it('préfère passer après un shop bradé si ça rapporte plus', () => {
  const { items: quartz } = buildCatalog(
    [shop({ price: 100 }), shop({ price: 250 }), shop({ price: 250 })],
    [shopPrice('cactus:a', [100, 250], { median7d: 250, sales7d: 9, volume7d: 1000 })],
    [],
  );
  expect(recommendStock(quartz, 1)[0]).toMatchObject({ price: 245, income: 122_500 });
});

it("note les points forts d'après les places", () => {
  const boards = {
    slimeeco_balance_value: [
      ['Bob', 9],
      ['Alice', 5],
    ] as [string, number][],
  };
  const shape = describeShape({ updatedAt: '', boards }, 'alice');
  expect(shape.find(({ label }) => label === 'Fortune')?.score).toBe(99);
  expect(shape.find(({ label }) => label === 'Donjon')?.score).toBe(0);
});

it('garde une île intacte dans un lien, et ignore les blocs inconnus', () => {
  const build = new Map([
    [0, 'A'],
    [1, 'A'],
    [40, 'C'],
  ]);
  expect(encodeBuild(build)).toBe('A2_38C');
  expect(decodeBuild('A2_38C', 'ABC')).toEqual(build);
  expect(decodeBuild('Z3A', 'ABC')).toEqual(new Map([[3, 'A']]));
  expect(decodeBuild('A999999999', 'ABC').size).toBe(14 ** 3);
});

it("revient au départ après un tour complet de l'île", () => {
  const cell = { x: 2, y: 5, z: 1 };
  expect(rotate(cell, 4)).toEqual(cell);
  expect(rotate(rotate(cell, 1), -1)).toEqual(cell);
  expect(toCell(toIndex(cell))).toEqual(cell);
});
