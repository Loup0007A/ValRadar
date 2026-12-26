import { expect, it } from 'vitest';
import { shop } from '@/test/builders';
import { buildCatalog } from './catalog';
import { appendPrices, priceIndex, priceSeries } from './priceArchive';

const at = (iso: string) => Date.parse(iso);
const itemsAt = (price: number) => buildCatalog([shop({ price })], [], []).items;

it('aligne les prix sur les dates, trous compris, et oublie les vieux relevés', () => {
  let archive = appendPrices({ times: [], prices: {} }, itemsAt(1), at('2026-10-01T00:00:00Z'));
  archive = appendPrices(archive, itemsAt(10), at('2026-12-20T00:00:00Z'));
  archive = appendPrices(archive, [], at('2026-12-21T00:00:00Z'));
  archive = appendPrices(archive, itemsAt(12), at('2026-12-22T00:00:00Z'));

  expect(archive.prices['cactus--cactus']).toEqual([10, null, 12]);
  expect(priceSeries(archive, 'cactus--cactus')).toEqual([
    { time: at('2026-12-20T00:00:00Z'), price: 10 },
    { time: at('2026-12-22T00:00:00Z'), price: 12 },
  ]);
});

it('calcule un indice que les objets apparus ou disparus ne faussent pas', () => {
  const times = ['2026-12-20T00:00:00Z', '2026-12-21T00:00:00Z', '2026-12-22T00:00:00Z'];
  const archive = { times, prices: { a: [10, 20, 20], b: [40, 20, null], c: [null, 900, 1800] } };
  expect(priceIndex(archive).map(({ price }) => Math.round(price))).toEqual([100, 100, 141]);
});
