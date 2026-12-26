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
const RELAX_STEPS = 260;

/** Place une île par commerçant ouvert, selon les coordonnées réelles de ses shops. */
export function layoutArchipelago(items: readonly Item[]): Island[] {
  const merchants = listMerchants(items).filter(({ shops }) => shops.length > 0);
  const places = merchants.map(({ shops }) => shops[0]?.offer.location ?? { x: 0, z: 0 });
  const reach = Math.max(1, ...places.flatMap(({ x, z }) => [Math.abs(x), Math.abs(z)]));
  const points = places.map(({ x, z }) => ({
    x: 0.5 + (x / reach) * 0.44,
    y: 0.5 + (z / reach) * 0.42,
  }));
  spreadOut(points);

  return merchants.map((merchant, index) => {
    const count = merchant.shops.length;
    const byCategory = Map.groupBy(merchant.shops, ({ item }) => categoryOf(item.material));
    return {
      merchant,
      x: points[index]?.x ?? 0.5,
      y: points[index]?.y ?? 0.5,
      size: count >= 20 ? 4 : count >= 8 ? 3 : count >= 3 ? 2 : 1,
      categories: [...byCategory]
        .sort(([, a], [, b]) => b.length - a.length)
        .map(([category]) => category),
    };
  });
}

/** Écarte doucement les îles qui se chevauchent, sans hasard : la carte est la même pour tous. */
function spreadOut(points: { x: number; y: number }[]) {
  for (let step = 0; step < RELAX_STEPS; step++) {
    points.forEach((a, i) => {
      for (const [offset, b] of points.slice(i + 1).entries()) {
        const dx = (b.x - a.x) / SPACING.x;
        const dy = (b.y - a.y) / SPACING.y;
        const distance = Math.hypot(dx, dy);
        if (distance >= 1) continue;
        // Deux shops exactement au même endroit s'écartent selon leur rang.
        const angle = distance > 0.001 ? Math.atan2(dy, dx) : i + offset;
        const push = (1 - distance) / 4;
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
