import type { BoardsArchive } from '@/api/archive';
import { describeShapes, FACET_NAMES, type FacetName } from './playerShape';

export interface Star {
  name: string;
  /** Ce que le joueur fait de mieux : il brille dans cette constellation. */
  facet: FacetName;
  score: number;
  /** Position, en fraction du ciel. */
  x: number;
  y: number;
}

export interface Constellation {
  facet: FacetName;
  /** Centre de la figure, en fraction du ciel. */
  x: number;
  y: number;
  stars: Star[];
  /** Étoiles les plus brillantes, dans l'ordre où les relier. */
  figure: Star[];
}

const FIGURE_SIZE = 7;
const CENTERS = [
  [0.18, 0.3],
  [0.5, 0.3],
  [0.82, 0.3],
  [0.18, 0.78],
  [0.5, 0.78],
  [0.82, 0.78],
] as const;
/** Demi-largeur et demi-hauteur d'une constellation. */
const REACH = { x: 0.15, y: 0.18 };
/** Tour de cadran des étoiles reliées : les trois premières s'écartent au plus, pour leurs noms. */
const FIGURE_TURNS = [0.04, 0.38, 0.7, 0.21, 0.54, 0.87, 0.96];

/** Nombre stable entre 0 et 1, propre à chaque pseudo : le ciel est le même à chaque visite. */
function hash(text: string, seed: number): number {
  let value = seed;
  for (const letter of text) value = Math.imul(value ^ letter.charCodeAt(0), 16777619);
  return ((value ^ (value >>> 15)) >>> 0) / 4294967296;
}

/** Une étoile par joueur classé, dans la constellation de son point fort, les meilleurs au centre. */
export function mapSky(archive: BoardsArchive): Constellation[] {
  const best = describeShapes(archive).map(({ name, facets }) => {
    const { label, score } = facets.reduce((top, facet) => (facet.score > top.score ? facet : top));
    return { name, facet: label, score };
  });
  const groups = Map.groupBy(best, ({ facet }) => facet);

  return FACET_NAMES.map((facet, index) => {
    const [centerX, centerY] = CENTERS[index] ?? [0.5, 0.5];
    const members = (groups.get(facet) ?? []).sort((a, b) => b.score - a.score);
    const stars = members.map((member, rank): Star => {
      const { turn, radius } = place(member.name, rank, members.length);
      return {
        ...member,
        x: centerX + Math.sin(turn * Math.PI * 2) * radius * REACH.x,
        y: centerY - Math.cos(turn * Math.PI * 2) * radius * REACH.y,
      };
    });
    return {
      facet,
      x: centerX,
      y: centerY,
      stars,
      figure: linkStars(stars.slice(0, FIGURE_SIZE)),
    };
  });
}

/** Les meilleures dessinent la figure ; les autres se répartissent tout autour. */
function place(name: string, rank: number, count: number): { turn: number; radius: number } {
  const jitter = hash(name, 31);
  const turn = FIGURE_TURNS[rank];
  if (turn !== undefined) return { turn, radius: 0.42 + jitter * 0.2 };
  // Angle d'or et racine : la même place pour chacune, sans rangées visibles.
  return {
    turn: rank * 0.382 + jitter * 0.1,
    radius: 0.2 + Math.sqrt(rank / count) * 0.85,
  };
}

/** De proche en proche, pour un tracé lisible. */
export function linkStars(stars: readonly Star[]): Star[] {
  const remaining = [...stars];
  const path = remaining.splice(0, 1);
  while (remaining.length > 0) {
    const last = path.at(-1);
    if (!last) break;
    const distances = remaining.map(({ x, y }) => Math.hypot(x - last.x, y - last.y));
    path.push(...remaining.splice(distances.indexOf(Math.min(...distances)), 1));
  }
  return path;
}

export interface StarPlace {
  /** Rang dans sa constellation, à partir de 1. */
  rank: number;
  above: Star | null;
  below: Star | null;
}

/** Place d'une étoile parmi celles de sa constellation, et ses deux voisines au classement. */
export function placeOf(sky: readonly Constellation[], star: Star): StarPlace {
  const stars = sky.find(({ facet }) => facet === star.facet)?.stars ?? [];
  const index = stars.indexOf(star);
  return {
    rank: index + 1,
    above: stars[index - 1] ?? null,
    below: stars[index + 1] ?? null,
  };
}

/** L'étoile de ce pseudo, ou la première dont le pseudo commence ainsi. */
export function findStar(sky: readonly Constellation[], query: string): Star | null {
  const wanted = query.trim().toLowerCase();
  if (!wanted) return null;
  const stars = sky.flatMap((constellation) => constellation.stars);
  return (
    stars.find(({ name }) => name.toLowerCase() === wanted) ??
    stars.find(({ name }) => name.toLowerCase().startsWith(wanted)) ??
    null
  );
}
