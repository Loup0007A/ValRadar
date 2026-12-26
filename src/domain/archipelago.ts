import { categoryOf, type Category } from './category';
import { listMerchants, type Merchant } from './merchants';
import type { Item } from './types';

export interface Island {
  merchant: Merchant;
  /** Centre, en fraction de la largeur et de la hauteur de la carte. */
  x: number;
  y: number;
  /** De 1 (un étal) à 4 (grand marché). */
  size: number;
  /** Catégories des shops ouverts, la plus fournie d'abord. */
  categories: Category[];
}

/** Largeur et hauteur minimales réservées à une île, en fraction de la carte. */
const SPACING = { x: 0.088, y: 0.082 };
/** Place prise par une île selon sa taille. */
const FOOTPRINTS = [0.85, 0.95, 1.1, 1.35];
const RELAX_STEPS = 260;

/** Place une île par commerçant ouvert, d'après les coordonnées de ses shops. */
export function layoutArchipelago(items: readonly Item[]): Island[] {
  const merchants = listMerchants(items).filter(({ shops }) => shops.length > 0);
  const places = merchants.map(({ shops }) => shops[0]?.offer.location ?? { x: 0, z: 0 });
  const xs = spreadAlongAxis(places.map(({ x }) => x));
  const ys = spreadAlongAxis(places.map(({ z }) => z));
  const points = places.map((_, index) => ({
    x: 0.06 + (xs[index] ?? 0.5) * 0.88,
    y: 0.08 + (ys[index] ?? 0.5) * 0.84,
  }));
  const sizes = merchants.map(({ shops }) => sizeOf(shops.length));
  spreadOut(points, sizes);

  return merchants.map((merchant, index) => {
    const byCategory = Map.groupBy(merchant.shops, ({ item }) => categoryOf(item.material));
    return {
      merchant,
      x: points[index]?.x ?? 0.5,
      y: points[index]?.y ?? 0.5,
      size: sizes[index] ?? 1,
      categories: [...byCategory]
        .sort(([, a], [, b]) => b.length - a.length)
        .map(([category]) => category),
    };
  });
}

/** Part du rang dans la position ; le reste vient de la vraie coordonnée. */
const RANK_WEIGHT = 0.75;

/**
 * Ramène des coordonnées entre 0 et 1. Les îles de Valane se serrent au bord du monde : leur rang
 * remplit le vide du centre sans changer qui est à l'ouest ou au nord de qui.
 */
function spreadAlongAxis(values: readonly number[]): number[] {
  const sorted = values.toSorted((a, b) => a - b);
  const [min, max] = [sorted[0] ?? 0, sorted.at(-1) ?? 0];
  return values.map((value) => {
    const rank = values.length > 1 ? sorted.indexOf(value) / (values.length - 1) : 0.5;
    const place = max > min ? (value - min) / (max - min) : 0.5;
    return rank * RANK_WEIGHT + place * (1 - RANK_WEIGHT);
  });
}

const sizeOf = (shops: number): number => (shops >= 20 ? 4 : shops >= 8 ? 3 : shops >= 3 ? 2 : 1);

/** Écarte doucement les îles qui se chevauchent, sans hasard : la carte est la même pour tous. */
function spreadOut(points: { x: number; y: number }[], sizes: readonly number[]) {
  const footprint = (index: number) => FOOTPRINTS[(sizes[index] ?? 1) - 1] ?? 1;
  for (let step = 0; step < RELAX_STEPS; step++) {
    points.forEach((a, i) => {
      for (const [offset, b] of points.slice(i + 1).entries()) {
        const dx = (b.x - a.x) / SPACING.x;
        const dy = (b.y - a.y) / SPACING.y;
        const distance = Math.hypot(dx, dy);
        const needed = (footprint(i) + footprint(i + 1 + offset)) / 2;
        if (distance >= needed) continue;
        // Deux shops exactement au même endroit s'écartent selon leur rang.
        const angle = distance > 0.001 ? Math.atan2(dy, dx) : i + offset;
        const push = (needed - distance) / 4;
        a.x -= Math.cos(angle) * push * SPACING.x;
        a.y -= Math.sin(angle) * push * SPACING.y;
        b.x += Math.cos(angle) * push * SPACING.x;
        b.y += Math.sin(angle) * push * SPACING.y;
      }
    });
    for (const point of points) {
      point.x = Math.min(0.95, Math.max(0.05, point.x));
      point.y = Math.min(0.93, Math.max(0.07, point.y));
    }
  }
}
