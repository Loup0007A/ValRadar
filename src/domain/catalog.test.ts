import { describe, expect, it } from 'vitest';
import { auction, shop, shopPrice } from '@/test/builders';
import { buildCatalog, searchItems } from './catalog';

function onlyItem(...args: Parameters<typeof buildCatalog>) {
  const [item, ...others] = buildCatalog(...args).items;
  if (!item || others.length > 0) throw new Error('Un seul objet attendu');
  return item;
}

describe('buildCatalog', () => {
  it('regroupe les shops de même matériau et de même nom, aux symboles près', () => {
    const item = onlyItem([shop({ name: '☀ Cactus ☀' }), shop({ name: 'cactus ' })], [], []);
    expect(item.id).toBe('cactus--cactus');
    expect(item.sellers).toHaveLength(2);
  });

  it('écarte les shops vides et trie vendeurs et acheteurs par intérêt', () => {
    const item = onlyItem(
      [
        shop({ price: 12 }),
        shop({ price: 9 }),
        shop({ price: 1, remainingStock: 0 }),
        shop({ type: 'buy', price: 5 }),
        shop({ type: 'buy', price: 7 }),
      ],
      [],
      [],
    );
    expect(item.sellers.map((offer) => offer.unitPrice)).toEqual([9, 12]);
    expect(item.buyers.map((offer) => offer.unitPrice)).toEqual([7, 5]);
    expect(item.idle.map((offer) => offer.unitPrice)).toEqual([1]);
  });

  it("rattache l'historique dont les bornes sont celles des shops actifs", () => {
    const item = onlyItem(
      [shop({ price: 9 }), shop({ price: 12 })],
      [
        shopPrice('cactus:autre', [40], { median7d: 40, sales7d: 50 }),
        shopPrice('cactus:nature', [9, 12], { median7d: 11, sales7d: 20, volume7d: 300 }),
      ],
      [],
    );
    expect(item.identity).toBe('same');
    expect(item.history).toEqual({
      median: 11,
      average: 11,
      average24h: null,
      sales: 20,
      volume: 300,
    });
    expect(item.estimate).toMatchObject({ price: 11, confidence: 'high', basis: 'history' });
  });

  it('signale les variantes mélangées et ne leur donne pas de prix', () => {
    const book = { name: 'Livre enchanté', material: 'ENCHANTED_BOOK' };
    const item = onlyItem(
      [shop({ ...book, price: 500 }), shop({ ...book, price: 9000 })],
      [shopPrice('enchanted_book:a', [500]), shopPrice('enchanted_book:b', [9000])],
      [],
    );
    expect(item.identity).toBe('mixed');
    expect(item.estimate).toBeNull();
  });

  it('ne déduit rien quand plusieurs clés ont les mêmes bornes', () => {
    const item = onlyItem(
      [shop(), shop()],
      [shopPrice('cactus:a', [10]), shopPrice('cactus:b', [10])],
      [],
    );
    expect(item.identity).toBe('unknown');
    expect(item.history).toBeNull();
  });

  it('ignore les annonces déjà vendues', () => {
    const item = onlyItem([], [], [auction(), auction({ status: 'SOLD' })]);
    expect(item.auctions).toHaveLength(1);
  });
});

describe('searchItems', () => {
  const { items } = buildCatalog(
    [
      shop({ name: 'Minerai de quartz', material: 'NETHER_QUARTZ_ORE' }),
      shop({ name: 'Quartz du Nether', material: 'QUARTZ' }),
      shop({ name: 'Émeraude', material: 'EMERALD' }),
    ],
    [],
    [],
  );
  const names = (query: string) => searchItems(items, query).map((item) => item.name);

  it('ignore les accents et met en tête les noms qui commencent par la recherche', () => {
    expect(names('emeraude')).toEqual(['Émeraude']);
    expect(names('quartz')).toEqual(['Quartz du Nether', 'Minerai de quartz']);
  });

  it('cherche les mots dans le désordre', () => {
    expect(names('nether quartz')).toEqual(['Quartz du Nether']);
  });
});
