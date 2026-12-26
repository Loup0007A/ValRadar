import { describe, expect, it } from 'vitest';
import { auction, shop, shopPrice } from '@/test/builders';
import { buildCatalog } from './catalog';
import { findBargains, findResales } from './deals';

describe('findBargains', () => {
  it('retient les offres au moins 20 % sous le prix des ventes, la meilleure en premier', () => {
    const { items } = buildCatalog(
      [50, 70, 90, 100].map((price) => shop({ price })),
      [shopPrice('cactus:nature', [50, 100], { median7d: 100, sales7d: 12 })],
      [],
    );
    expect(findBargains(items).map(({ offer }) => offer.unitPrice)).toEqual([50, 70]);
  });

  it('se méfie des prix demandés trop dispersés', () => {
    const { items } = buildCatalog(
      [45, 1000, 10_000, 100_000, 1_000_000].map((price) => shop({ price })),
      [],
      [],
    );
    expect(items[0]?.estimate?.confidence).toBe('low');
    expect(findBargains(items)).toEqual([]);
  });

  it("compare les annonces de l'hôtel des ventes entre elles", () => {
    const { items } = buildCatalog(
      [],
      [],
      [100_000, 150_000, 150_000].map((unitPrice) => auction({ unitPrice })),
    );
    expect(findBargains(items)).toHaveLength(1);
  });
});

describe('findResales', () => {
  const offers = [
    shop({ price: 10, remainingStock: 30 }),
    shop({ type: 'buy', price: 15, remainingStock: 20, ownerName: 'Bob' }),
  ];

  it('limite le gain à la quantité que les deux shops permettent', () => {
    const { items } = buildCatalog(offers, [shopPrice('cactus:nature', [10, 15])], []);
    expect(findResales(items)).toMatchObject([{ quantity: 20, unitProfit: 5, totalProfit: 100 }]);
  });

  it("ne propose rien si les deux shops n'échangent peut-être pas le même objet", () => {
    const variants = [shopPrice('cactus:a', [10]), shopPrice('cactus:b', [15])];
    expect(findResales(buildCatalog(offers, variants, []).items)).toEqual([]);
  });
});
