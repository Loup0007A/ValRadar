import { CATEGORIES, categoryOf, type Category } from './category';
import { stockDays, type Traded } from './trade';
import type { Item } from './types';

export interface Blip {
  item: Traded;
  category: Category;
  daysLeft: number;
  /** Position dans un disque de rayon 1, le centre étant la rupture. */
  x: number;
  y: number;
  /** Direction depuis le centre, en tours : 0 en haut, dans le sens des aiguilles d'une montre. */
  turn: number;
}

export interface Ring {
  days: number;
  radius: number;
}

/** Au-delà, le stock est si large que la différence n'intéresse plus personne. */
const MAX_DAYS = 60;
const MIN_RADIUS = 0.09;
/** Laisse la place d'une icône entière au bord du disque. */
const OUTER_RADIUS = 0.92;

/** Échelle racine : elle étale les premiers jours, ceux qui comptent. */
const radiusOf = (days: number): number =>
  MIN_RADIUS + (OUTER_RADIUS - MIN_RADIUS) * Math.sqrt(Math.min(days, MAX_DAYS) / MAX_DAYS);

export const RINGS: Ring[] = [3, 7, 30, MAX_DAYS].map((days) => ({ days, radius: radiusOf(days) }));

/**
 * Place chaque objet qui se vend : une direction par catégorie, et d'autant plus près du centre que
 * les shops seront vite vides.
 */
export function placeBlips(items: readonly Item[]): Blip[] {
  const traded = items.flatMap((item) => {
    const daysLeft = stockDays(item);
    return daysLeft === null || item.history === null
      ? []
      : [
          {
            item: { ...item, history: item.history },
            daysLeft,
            category: categoryOf(item.material),
          },
        ];
  });
  const groups = Map.groupBy(traded, ({ category }) => category);
  const present = CATEGORIES.filter((category) => groups.has(category));

  return present.flatMap((category, sector) => {
    const members = (groups.get(category) ?? []).sort((a, b) => a.daysLeft - b.daysLeft);
    return members.map((member, index) => {
      // Les objets d'une catégorie alternent dans leur secteur pour ne pas se cacher.
      const spread = ((index * 0.618) % 1) * 0.76 + 0.12;
      const turn = (sector + spread) / present.length;
      const angle = turn * Math.PI * 2;
      const radius = radiusOf(member.daysLeft);
      return { ...member, turn, x: Math.sin(angle) * radius, y: -Math.cos(angle) * radius };
    });
  });
}
