import type { History, Item } from './types';

export type Traded = Item & { history: History };

const isTraded = (item: Item): item is Traded => item.history !== null;

/** Argent échangé en 7 jours dans les shops. */
export const turnover = ({ history }: Traded): number => history.median * history.volume;

export function topSelling(items: readonly Item[], count: number): Traded[] {
  return items
    .filter(isTraded)
    .sort((a, b) => turnover(b) - turnover(a))
    .slice(0, count);
}

/**
 * Jours avant que les shops soient vides, au rythme de la semaine. Null sans demande mesurable :
 * trop peu de ventes, ou un shop acheteur dont les rachats se mélangent aux ventes dans l'API.
 */
export function stockDays({ history, buyers, sellers }: Item): number | null {
  if (!history || history.sales < MIN_SALES || buyers.length > 0) return null;
  const stock = sellers.reduce((sum, { quantity }) => sum + quantity, 0);
  return stock / (history.volume / 7);
}

export interface Shortage {
  item: Traded;
  /** Jours avant rupture au rythme de la semaine ; 0 si tous les shops sont vides. */
  daysLeft: number;
}

/** En dessous, une ou deux ventes isolées passeraient pour une vraie demande. */
const MIN_SALES = 3;
const MAX_DAYS_LEFT = 7;

/** Objets qui se vendent mais dont les shops seront vides sous une semaine : bons à mettre en vente. */
export function findShortages(items: readonly Item[]): Shortage[] {
  return items
    .filter(isTraded)
    .flatMap((item) => {
      const daysLeft = stockDays(item);
      return daysLeft !== null && daysLeft < MAX_DAYS_LEFT ? [{ item, daysLeft }] : [];
    })
    .sort((a, b) => turnover(b.item) - turnover(a.item));
}

export interface PriceMove {
  item: Traded;
  /** Prix moyen des dernières 24 h. */
  price: number;
  /** Écart avec la moyenne sur 7 jours : 0,1 pour +10 %. */
  change: number;
}

const MIN_CHANGE = 0.03;

export function findPriceMoves(items: readonly Item[]): PriceMove[] {
  return items
    .filter(isTraded)
    .flatMap((item) => {
      const { average, average24h, sales } = item.history;
      if (average24h === null || average <= 0 || sales < MIN_SALES) return [];
      return [{ item, price: average24h, change: average24h / average - 1 }];
    })
    .filter(({ change }) => Math.abs(change) >= MIN_CHANGE)
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
}
