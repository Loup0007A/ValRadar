import { expect, it } from 'vitest';
import { shop, shopPrice } from '@/test/builders';
import { buildCatalog } from './catalog';
import { findMakeweights, judgeTrade, weigh } from './barter';
import { forecastSlot, recommendStock } from './chest';
import { describeShape } from './playerShape';
import { scan } from './radar';
import { findStar, mapSky, placeOf } from './sky';
import { layoutTreemap } from './treemap';
import { adviseDay, forecastMarket, forecastWeek, marketTension } from './weather';
import { decodeBuild, encodeBuild, rotate, strokeCells, toCell, toIndex } from './workshop';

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
    scan(items, 'penuries').echoes.map(({ item, x, y }) => [item.name, Math.hypot(x, y)]),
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

it('capte les bonnes affaires, la plus bradée au plus près du centre', () => {
  const { items: discounted } = buildCatalog(
    [20, 60, 100].map((price) => shop({ price, ownerName: `Vendeur ${price}` })),
    [shopPrice('cactus:a', [20, 100], { median7d: 100, sales7d: 9, volume7d: 90 })],
    [],
  );
  const { echoes, sectors } = scan(discounted, 'affaires');
  expect(sectors).toEqual([{ category: 'Plantes', start: 0, end: 1 }]);
  expect(echoes.map(({ offer }) => offer?.owner)).toEqual(['Vendeur 20', 'Vendeur 60']);
});

it('pèse un échange et prévient quand un prix est incertain', () => {
  const catalog = buildCatalog(
    [shop({ price: 10 }), shop({ name: 'Sable', material: 'SAND', price: 4 })],
    [
      shopPrice('cactus:a', [10], { median7d: 10, sales7d: 9, volume7d: 70 }),
      shopPrice('sand:a', [4], { median7d: 4, sales7d: 1, volume7d: 1 }),
    ],
    [],
  );
  const given = weigh([{ itemId: 'cactus--cactus', quantity: 10 }], 0, catalog);
  expect(judgeTrade(given, weigh([], 98, catalog))).toMatchObject({ isFair: true, gain: -2 });
  const received = weigh([{ itemId: 'sand--sable', quantity: 50 }], 0, catalog);
  expect(judgeTrade(given, received)).toMatchObject({ gain: 100, tilt: 0.5, isUnsure: true });
  const withoutPrice = {
    ...received,
    loads: received.loads.map((load) => ({ ...load, value: null })),
  };
  const verdict = judgeTrade(given, withoutPrice);
  expect(verdict).toMatchObject({ tilt: 0, isFair: false });
  expect(verdict.unpriced).toHaveLength(1);
});

it('annonce un orage quand le stock fond et du soleil quand il abonde', () => {
  const forecasts = forecastMarket(items);
  const skies = new Map(forecasts.map(({ category, sky }) => [category, sky]));
  expect(skies.get('Plantes')).toBe('orage');
  expect(skies.get('Blocs')).toBe('soleil');
  expect(skies.get('Livres')).toBe('brouillard');
  expect(marketTension(forecasts)).toBeCloseTo(0.4);
});

it('range chaque joueur une seule fois, dans son meilleur domaine', () => {
  const entries = (names: string[]) => names.map((name): [string, number] => [name, 1]);
  const sky = mapSky({
    updatedAt: '',
    boards: {
      slimeeco_balance_value: entries(['Alice', 'Bob']),
      skill_donjon: entries(['Bob', 'Alice', 'Chloé']),
    },
  });
  const stars = sky.flatMap(({ facet, stars: members }) =>
    members.map(({ name }) => [name, facet]),
  );
  expect(stars).toEqual([
    ['Alice', 'Fortune'],
    ['Bob', 'Fortune'],
    ['Chloé', 'Donjon'],
  ]);
  const bob = findStar(sky, 'bo');
  if (!bob) throw new Error('Bob introuvable');
  expect(placeOf(sky, bob)).toMatchObject({ rank: 2, above: { name: 'Alice' }, below: null });
  expect(findStar(sky, ' ')).toBeNull();
});

it('date les ruptures de la semaine et conseille de vendre ce qui va manquer', () => {
  // 5 cactus en stock pour 10 vendus par jour : vides en une demi-journée.
  const { empty, days } = forecastWeek(items, new Date(2026, 11, 26, 18));
  expect(empty).toEqual([]);
  expect(days).toHaveLength(7);
  expect(days.map(({ shortages }) => shortages.length)).toEqual([0, 1, 0, 0, 0, 0, 0]);
  expect(adviseDay(items)).toMatchObject({ sell: { item: { name: 'Cactus' } }, buy: null });
});

it('propose un appoint de la valeur qui manque, sans objet déjà posé', () => {
  const catalog = { items, byId: new Map(items.map((item) => [item.id, item])) };
  const names = (excluded: string[]) =>
    findMakeweights(200, catalog, new Set(excluded), 5).map(
      ({ item, quantity }) => `${quantity} ${item.name}`,
    );
  expect(names([])).toEqual(['50 Sable', '20 Cactus']);
  expect(names(['sand--sable'])).toEqual(['20 Cactus']);
});

it('repère les reventes, la plus rentable au plus près du centre', () => {
  const { items: market } = buildCatalog(
    [
      shop({ price: 10, ownerName: 'Alice' }),
      shop({ price: 40, ownerName: 'Bob', type: 'buy' }),
      shop({ name: 'Sable', material: 'SAND', price: 4 }),
      shop({ name: 'Sable', material: 'SAND', price: 5, type: 'buy' }),
    ],
    [shopPrice('cactus:a', [10, 40]), shopPrice('sand:a', [4, 5])],
    [],
  );
  const { echoes } = scan(market, 'reventes');
  const byName = new Map(echoes.map((echo) => [echo.item.name, echo]));
  expect(byName.get('Cactus')).toMatchObject({ value: 4, resale: { to: { owner: 'Bob' } } });
  expect(byName.get('Cactus')?.distance).toBeLessThan(byName.get('Sable')?.distance ?? 0);
});

it("garde un geste large et symétrique à l'intérieur de l'île", () => {
  const corner = { x: 0, y: 0, z: 0 };
  expect(strokeCells(corner, { mirrored: false, wide: true })).toHaveLength(4);
  const mirrored = strokeCells(corner, { mirrored: true, wide: false });
  expect(mirrored).toEqual([corner, { x: 13, y: 0, z: 0 }]);
});
