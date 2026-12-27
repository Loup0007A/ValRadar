import { CATEGORIES, categoryOf, type Category } from './category';
import { findBargains, findResales, type Resale } from './deals';
import { stockDays, turnover } from './trade';
import type { Item, Offer } from './types';

export type RadarMode = 'penuries' | 'affaires' | 'reventes' | 'prix';

/** Ce que le radar capte, avant de lui donner une place. */
interface Signal {
  id: string;
  item: Item;
  price: number;
  /** 0 au centre, 1 au bord. */
  distance: number;
  /** Importance, qui donne la taille de l'écho. */
  weight: number;
  /** Mesure propre au mode : jours de stock, réduction, multiplicateur ou variation de prix. */
  value: number;
  /** Offre à saisir, pour une bonne affaire ou une revente. */
  offer?: Offer;
  resale?: Resale;
}

export interface Echo extends Signal {
  category: Category;
  /** Position dans un disque de rayon 1. */
  x: number;
  y: number;
  /** Direction en tours : 0 en haut, dans le sens des aiguilles d'une montre. */
  turn: number;
}

export interface Sector {
  category: Category;
  start: number;
  end: number;
}

export interface Ring {
  value: number;
  radius: number;
}

/** Au-delà de 60 jours de stock, la différence n'intéresse plus personne. */
const MAX_DAYS = 60;
const MIN_DISCOUNT = 0.05;
/** Variation de prix qui place un écho en plein centre. */
const MAX_CHANGE = 0.5;
const MIN_CHANGE = 0.01;

const daysToDistance = (days: number): number => Math.sqrt(Math.min(days, MAX_DAYS) / MAX_DAYS);
const discountToDistance = (discount: number): number => 1 - discount;
/** Revendre deux fois plus cher place à mi-chemin, dix fois plus cher presque au centre. */
const multiplierToDistance = (multiplier: number): number => 1 / multiplier;
const changeToDistance = (change: number): number =>
  1 - Math.min(Math.abs(change), MAX_CHANGE) / MAX_CHANGE;

const MIN_RADIUS = 0.08;
/** Laisse la place d'une icône entière au bord du disque. */
const MAX_RADIUS = 0.92;
const toRadius = (distance: number): number => MIN_RADIUS + (MAX_RADIUS - MIN_RADIUS) * distance;

const rings = (values: readonly number[], toDistance: (value: number) => number): Ring[] =>
  values.map((value) => ({ value, radius: toRadius(toDistance(value)) }));

const MODES: Record<RadarMode, { rings: Ring[]; listen: (items: readonly Item[]) => Signal[] }> = {
  penuries: {
    rings: rings([3, 7, 30, MAX_DAYS], daysToDistance),
    listen: (items) =>
      items.flatMap((item) => {
        const days = stockDays(item);
        if (days === null || !item.history) return [];
        const { history } = item;
        return {
          id: item.id,
          item,
          price: history.median,
          distance: daysToDistance(days),
          weight: turnover({ ...item, history }),
          value: days,
        };
      }),
  },
  affaires: {
    rings: rings([0.75, 0.5, 0.25], discountToDistance),
    listen: (items) =>
      findBargains(items, MIN_DISCOUNT).map(({ item, offer, fairPrice, discount }) => ({
        id: offer.id,
        item,
        price: offer.unitPrice,
        distance: discountToDistance(discount),
        weight: (fairPrice - offer.unitPrice) * offer.quantity,
        value: discount,
        offer,
      })),
  },
  reventes: {
    rings: rings([4, 2, 1.25], multiplierToDistance),
    listen: (items) =>
      findResales(items).map((resale) => {
        const { item, from, to, totalProfit } = resale;
        const multiplier = to.unitPrice / from.unitPrice;
        return {
          id: item.id,
          item,
          price: from.unitPrice,
          distance: multiplierToDistance(multiplier),
          weight: totalProfit,
          value: multiplier,
          offer: from,
          resale,
        };
      }),
  },
  prix: {
    rings: rings([0.4, 0.25, 0.1], changeToDistance),
    listen: (items) =>
      items.flatMap((item) => {
        const { history } = item;
        if (!history || history.average24h === null || history.average <= 0) return [];
        const change = history.average24h / history.average - 1;
        if (Math.abs(change) < MIN_CHANGE) return [];
        return {
          id: item.id,
          item,
          price: history.average24h,
          distance: changeToDistance(change),
          weight: turnover({ ...item, history }),
          value: change,
        };
      }),
  },
};

export interface Scan {
  echoes: Echo[];
  sectors: Sector[];
  rings: Ring[];
}

/** Donne une direction à chaque catégorie captée, et à chaque écho sa place dans son secteur. */
export function scan(items: readonly Item[], mode: RadarMode): Scan {
  const { rings: modeRings, listen } = MODES[mode];
  const signals = listen(items);
  const heaviest = Math.max(...signals.map(({ weight }) => weight), 1);
  const groups = Map.groupBy(signals, ({ item }) => categoryOf(item.material));
  const present = CATEGORIES.filter((category) => groups.has(category));

  const echoes = present.flatMap((category, sector) =>
    (groups.get(category) ?? [])
      .sort((a, b) => a.distance - b.distance)
      .map((signal, index): Echo => {
        // Les échos d'un secteur alternent pour ne pas se cacher.
        const spread = ((index * 0.618 + 0.3) % 1) * 0.72 + 0.14;
        const turn = (sector + spread) / present.length;
        const radius = toRadius(signal.distance);
        return {
          ...signal,
          category,
          weight: Math.sqrt(signal.weight / heaviest),
          turn,
          x: Math.sin(turn * Math.PI * 2) * radius,
          y: -Math.cos(turn * Math.PI * 2) * radius,
        };
      }),
  );
  return {
    echoes,
    rings: modeRings,
    sectors: present.map((category, index) => ({
      category,
      start: index / present.length,
      end: (index + 1) / present.length,
    })),
  };
}
