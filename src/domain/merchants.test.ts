import { expect, it } from 'vitest';
import { shop, shopPrice } from '@/test/builders';
import { layoutArchipelago } from './archipelago';
import { buildCatalog } from './catalog';
import { adviseMerchant, findMerchant, listMerchants, monopoliesOf } from './merchants';
import { simulateSale, suggestSalePrice } from './simulateSale';

const { items } = buildCatalog(
  [
    shop({ price: 95, remainingStock: 10 }),
    shop({ price: 100, ownerName: 'Bob', remainingStock: 5 }),
    shop({ price: 150, ownerName: 'Chloé' }),
    shop({ price: 90, ownerName: 'Bob', remainingStock: 0 }),
    shop({ name: 'Sable', material: 'SAND', price: 7, ownerName: 'Bob' }),
  ],
  [shopPrice('cactus:a', [95, 150], { median7d: 100, sales7d: 20, volume7d: 70 })],
  [],
);
const merchant = (name: string) => {
  const found = findMerchant(items, name);
  if (!found) throw new Error(`${name} introuvable`);
  return found;
};

it('retrouve un commerçant sans tenir compte des majuscules', () => {
  expect(findMerchant(items, 'bob')?.name).toBe('Bob');
  expect(findMerchant(items, 'personne')).toBeNull();
});

it('conseille de remplir, de baisser un prix ou de surveiller un concurrent', () => {
  expect(adviseMerchant(merchant('Bob')).map(({ kind }) => kind)).toEqual(['undercut', 'refill']);
  expect(adviseMerchant(merchant('Chloé')).map(({ kind }) => kind)).toEqual(['tooExpensive']);
  expect(adviseMerchant(merchant('Alice'))).toEqual([]);
});

it('repère les objets vendus par une seule personne', () => {
  expect(monopoliesOf(merchant('Bob')).map(({ name }) => name)).toEqual(['Sable']);
});

it("n'estime pas un stock au-dessus du prix conseillé", () => {
  expect(listMerchants(items).find(({ name }) => name === 'Chloé')?.stockValue).toBe(100 * 100);
});

it('simule une vente face aux concurrents', () => {
  const cactus = items.find(({ name }) => name === 'Cactus');
  if (!cactus) throw new Error('Cactus introuvable');
  expect(suggestSalePrice(cactus)).toBe(93.1);
  expect(simulateSale(cactus, 98, 20)).toMatchObject({ rank: 2, revenue: 1960, days: 3 });
});

it('dessine une île par commerçant, sans superposition', () => {
  const islands = layoutArchipelago(items);
  expect(islands).toHaveLength(3);
  expect(new Set(islands.map(({ x, y }) => `${x.toFixed(2)},${y.toFixed(2)}`)).size).toBe(3);
});

it("garde l'ordre des îles d'ouest en est", () => {
  const { items: scattered } = buildCatalog(
    [
      shop({ ownerName: 'Est', x: 110_000 }),
      shop({ ownerName: 'Ouest', x: -110_000 }),
      shop({ ownerName: 'Presque est', x: 100_000 }),
    ],
    [],
    [],
  );
  const westToEast = layoutArchipelago(scattered).sort((a, b) => a.x - b.x);
  expect(westToEast.map(({ merchant: { name } }) => name)).toEqual(['Ouest', 'Presque est', 'Est']);
});

it('ne compte pas un stock dont le prix ne repose sur rien', () => {
  const { items: joke } = buildCatalog(
    [shop({ name: 'Bâton', material: 'STICK', price: 1_000_000, remainingStock: 1728 })],
    [],
    [],
  );
  expect(findMerchant(joke, 'Alice')?.stockValue).toBe(0);
});
