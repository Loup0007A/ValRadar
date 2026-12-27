import { CATEGORIES, categoryOf, type Category } from './category';
import {
  findPriceMoves,
  findShortages,
  stockDays,
  turnover,
  type PriceMove,
  type Shortage,
  type Traded,
} from './trade';
import type { Item } from './types';

export type Sky = 'soleil' | 'eclaircies' | 'pluie' | 'orage' | 'brouillard';

export interface Forecast {
  category: Category;
  sky: Sky;
  /** De 0 (tout est calme, les acheteurs ont le choix) à 1 (pénurie, les vendeurs mènent). */
  tension: number;
  /** Variation moyenne des prix en 24 h ; null sans vente dans la journée. */
  change: number | null;
  /** Objets dont le stock tiendra moins d'une semaine, les plus vendus d'abord. */
  scarce: Item[];
  tradedCount: number;
}

const SCARCE_DAYS = 7;
/** Une hausse de 25 % des prix suffit à elle seule à faire un orage. */
const CHANGE_WEIGHT = 2.6;
const SCARCITY_WEIGHT = 0.8;

const skyOf = (tension: number): Sky => {
  if (tension >= 0.6) return 'orage';
  if (tension >= 0.32) return 'pluie';
  return tension >= 0.1 ? 'eclaircies' : 'soleil';
};

/** Les gros objets comptent plus, sans écraser les autres. */
const weightOf = (item: Traded): number => Math.sqrt(turnover(item));
const average = (values: readonly { value: number; weight: number }[]): number | null => {
  const total = values.reduce((sum, { weight }) => sum + weight, 0);
  return total > 0
    ? values.reduce((sum, { value, weight }) => sum + value * weight, 0) / total
    : null;
};

export function forecastMarket(items: readonly Item[]): Forecast[] {
  return CATEGORIES.map((category) => {
    const traded = items.flatMap((item): Traded[] =>
      item.history && categoryOf(item.material) === category
        ? [{ ...item, history: item.history }]
        : [],
    );
    const stocks = traded.flatMap((item) => {
      const days = stockDays(item);
      return days === null ? [] : [{ item, isScarce: days < SCARCE_DAYS }];
    });
    const change = average(
      traded.flatMap((item) => {
        const { average24h, average: usual } = item.history;
        return average24h === null || usual <= 0
          ? []
          : [{ value: average24h / usual - 1, weight: weightOf(item) }];
      }),
    );
    const scarcity =
      average(
        stocks.map(({ item, isScarce }) => ({ value: Number(isScarce), weight: weightOf(item) })),
      ) ?? 0;
    const tension = Math.min(
      1,
      Math.max(0, scarcity * SCARCITY_WEIGHT + (change ?? 0) * CHANGE_WEIGHT),
    );
    return {
      category,
      sky: traded.length === 0 ? 'brouillard' : skyOf(tension),
      tension,
      change,
      scarce: stocks
        .filter(({ isScarce }) => isScarce)
        .map(({ item }) => item)
        .sort((a, b) => turnover(b) - turnover(a)),
      tradedCount: traded.length,
    };
  });
}

/** Tension générale : moyenne des catégories qui vendent, selon leur nombre d'objets vendus. */
export const marketTension = (forecasts: readonly Forecast[]): number =>
  average(forecasts.map(({ tension, tradedCount }) => ({ value: tension, weight: tradedCount }))) ??
  0;

export interface DayForecast {
  date: Date;
  /** Objets dont les shops seront vides ce jour-là, si personne ne les remplit. */
  shortages: Shortage[];
}

export interface WeekForecast {
  /** Déjà introuvables en shop. */
  empty: Shortage[];
  /** D'aujourd'hui à dans six jours. */
  days: DayForecast[];
}

const DAY_MS = 86_400_000;
const WEEK = 7;

/** Prolonge le rythme de vente de la semaine pour dater les prochaines ruptures. */
export function forecastWeek(items: readonly Item[], now: Date): WeekForecast {
  const shortages = findShortages(items);
  const dayKey = (date: Date) => date.toDateString();
  const byDay = Map.groupBy(
    shortages.filter(({ daysLeft }) => daysLeft > 0),
    ({ daysLeft }) => dayKey(new Date(now.getTime() + daysLeft * DAY_MS)),
  );
  return {
    empty: shortages.filter(({ daysLeft }) => daysLeft === 0),
    days: Array.from({ length: WEEK }, (_, offset) => {
      const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
      return { date, shortages: byDay.get(dayKey(date)) ?? [] };
    }),
  };
}

export interface Advice {
  /** À mettre en vente : demandé, et bientôt introuvable. */
  sell: Shortage | null;
  /** À acheter : son prix vient de baisser, et une offre en profite. */
  buy: PriceMove | null;
  /** À laisser passer : son prix vient de grimper. */
  wait: PriceMove | null;
}

const MIN_MOVE = 0.05;

/** Un conseil de chaque sorte, sur l'objet qui brasse le plus d'argent. */
export function adviseDay(items: readonly Item[]): Advice {
  const moves = findPriceMoves(items).sort((a, b) => turnover(b.item) - turnover(a.item));
  const isCheap = ({ item }: PriceMove) =>
    (item.sellers[0]?.unitPrice ?? Infinity) < item.history.average;
  const [sell = null] = findShortages(items);
  return {
    sell,
    buy: moves.find((move) => move.change <= -MIN_MOVE && isCheap(move)) ?? null,
    wait: moves.find(({ item, change }) => change >= MIN_MOVE && item.id !== sell?.item.id) ?? null,
  };
}
