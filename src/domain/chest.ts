import type { Item } from './types';

export interface SlotForecast {
  /** Ventes attendues par semaine. */
  units: number;
  income: number;
  rivals: number;
}

/**
 * Ce qu'un objet rapporterait en une semaine. Hypothèse simple et prudente : les acheteurs se
 * partagent également entre toi et les vendeurs qui ne sont pas plus chers.
 */
export function forecastSlot(item: Item, price: number): SlotForecast {
  const rivals = item.sellers.filter(({ unitPrice }) => unitPrice <= price).length;
  const volume = item.buyers.length > 0 ? 0 : (item.history?.volume ?? 0);
  // Trop cher, on ne vend plus : la demande s'éteint à partir du double du prix habituel.
  const reference = item.history?.median ?? item.estimate?.price ?? price;
  const appeal = Math.min(1, Math.max(0, 2 - price / reference));
  const units = (volume * appeal) / (rivals + 1);
  return { units, income: units * price, rivals };
}

export interface Recommendation {
  item: Item;
  price: number;
  income: number;
}

/** Objets et prix qui rapporteraient le plus, prix testés autour du prix conseillé. */
export function recommendStock(items: readonly Item[], count: number): Recommendation[] {
  return items
    .flatMap((item): Recommendation[] => {
      if (!item.history || item.history.sales < 3) return [];
      const cheapest = item.sellers[0]?.unitPrice;
      const candidates = [
        item.history.median,
        ...(cheapest === undefined ? [] : [roundDown(cheapest * 0.98)]),
      ];
      const [best] = candidates
        .map((price) => ({ item, price, income: forecastSlot(item, price).income }))
        .sort((a, b) => b.income - a.income);
      return best && best.income > 0 ? [best] : [];
    })
    .sort((a, b) => b.income - a.income)
    .slice(0, count);
}

const roundDown = (price: number): number =>
  price >= 100 ? Math.floor(price) : Math.floor(price * 100) / 100;
