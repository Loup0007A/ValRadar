import type { MarketArchive } from '@/api/archive';
import type { Item } from './types';

const KEPT_MS = 60 * 86_400_000;

/** Ajoute les prix du moment au relevé et oublie ce qui a plus de 60 jours. */
export function appendPrices(
  archive: MarketArchive,
  items: readonly Item[],
  now: number,
): MarketArchive {
  const kept = archive.times.flatMap((time, index) =>
    now - Date.parse(time) < KEPT_MS ? [index] : [],
  );
  const current = new Map(items.map((item) => [item.id, item.estimate?.price ?? null]));
  const ids = new Set([...Object.keys(archive.prices), ...current.keys()]);

  const prices: MarketArchive['prices'] = {};
  for (const id of ids) {
    const row = [
      ...kept.map((index) => archive.prices[id]?.[index] ?? null),
      current.get(id) ?? null,
    ];
    if (row.some((price) => price !== null)) prices[id] = row;
  }
  return {
    times: [...kept.map((index) => archive.times[index] ?? ''), new Date(now).toISOString()],
    prices,
  };
}

export interface PricePoint {
  time: number;
  price: number;
}

export function priceSeries(archive: MarketArchive, itemId: string): PricePoint[] {
  return (archive.prices[itemId] ?? []).flatMap((price, index) => {
    const time = archive.times[index];
    return price === null || time === undefined ? [] : [{ time: Date.parse(time), price }];
  });
}

/**
 * Indice du coût de la vie, 100 au premier relevé : moyenne géométrique des variations des objets
 * présents d'un relevé au suivant. Un objet qui apparaît ou disparaît ne le fait donc pas bouger.
 */
export function priceIndex({ times, prices }: MarketArchive): PricePoint[] {
  const rows = Object.values(prices);
  let index = 100;
  return times.map((time, position) => {
    const changes = rows.flatMap((row) => {
      const [before, after] = [row[position - 1], row[position]];
      return before && after ? [Math.log(after / before)] : [];
    });
    if (changes.length > 0) {
      index *= Math.exp(changes.reduce((sum, change) => sum + change, 0) / changes.length);
    }
    return { time: Date.parse(time), price: index };
  });
}
