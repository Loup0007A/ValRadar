/** Une construction : pour chaque case occupée, la lettre de son bloc. */
export type Build = ReadonlyMap<number, string>;

export const SIDE = 14;
export const LAYERS = 14;
const CELLS = SIDE * SIDE * LAYERS;

export interface Cell {
  x: number;
  y: number;
  z: number;
}

export const isInside = ({ x, y, z }: Cell): boolean =>
  x >= 0 && y >= 0 && z >= 0 && x < SIDE && y < SIDE && z < LAYERS;

export const toIndex = ({ x, y, z }: Cell): number => (z * SIDE + y) * SIDE + x;

export const toCell = (index: number): Cell => ({
  x: index % SIDE,
  y: Math.floor(index / SIDE) % SIDE,
  z: Math.floor(index / (SIDE * SIDE)),
});

/** Tourne autour de l'axe vertical, d'un nombre de quarts de tour. */
export function rotate({ x, y, z }: Cell, quarters: number): Cell {
  let cell = { x, y, z };
  for (let turn = 0; turn < ((quarters % 4) + 4) % 4; turn++) {
    cell = { x: SIDE - 1 - cell.y, y: cell.x, z };
  }
  return cell;
}

export interface Brush {
  /** Reflète chaque geste de l'autre côté de l'île. */
  mirrored: boolean;
  /** Carré de 3 blocs de côté, à plat. */
  wide: boolean;
}

/** Cases touchées par un geste, la case visée en premier. */
export function strokeCells(cell: Cell, { mirrored, wide }: Brush): Cell[] {
  const reach = wide ? [0, -1, 1] : [0];
  const cells = reach.flatMap((dx) =>
    reach.map((dy) => ({ x: cell.x + dx, y: cell.y + dy, z: cell.z })),
  );
  const twins = mirrored ? cells.map(({ x, y, z }) => ({ x: SIDE - 1 - x, y, z })) : [];
  return [...cells, ...twins].filter(isInside);
}

/** Nombre de blocs de chaque sorte, les plus nombreux d'abord. */
export function countBlocks(build: Build): { letter: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const letter of build.values()) counts.set(letter, (counts.get(letter) ?? 0) + 1);
  return [...counts]
    .map(([letter, count]) => ({ letter, count }))
    .sort((a, b) => b.count - a.count);
}

const EMPTY = '_';

/**
 * « _94A3BC12 » : chaque lettre suivie de son nombre de répétitions, case après case. Assez court
 * pour tenir dans un lien.
 */
export function encodeBuild(build: Build): string {
  let text = '';
  let [previous, count] = ['', 0];
  const flush = () => {
    if (count > 0) text += count === 1 ? previous : `${previous}${count}`;
  };
  const last = Math.max(-1, ...build.keys());
  for (let index = 0; index <= last; index++) {
    const letter = build.get(index) ?? EMPTY;
    if (letter === previous) count++;
    else {
      flush();
      [previous, count] = [letter, 1];
    }
  }
  flush();
  return text;
}

/** Lit un lien ; tout ce qui n'est pas un bloc connu est ignoré. */
export function decodeBuild(text: string, letters: string): Build {
  const build = new Map<number, string>();
  let index = 0;
  for (const [, letter = '', repeat] of text.matchAll(/([A-Z_])(\d*)/g)) {
    const count = Math.min(repeat ? Number(repeat) : 1, CELLS - index);
    if (letters.includes(letter)) {
      for (let step = 0; step < count; step++) build.set(index + step, letter);
    }
    index += count;
    if (index >= CELLS) break;
  }
  return build;
}
