import type { BlockName } from '@/components/pixel/blocks';
import { noise } from '@/components/pixel/voxels';
import { isInside, SIDE, toIndex, type Build } from '@/domain/workshop';
import { letterOf } from './palette';

const CENTER = (SIDE - 1) / 2;
/** Hauteur du sol : dessous, il reste de la place pour le socle de l'île. */
const GROUND = 3;

type Put = (x: number, y: number, z: number, block: BlockName) => void;

function draw(paint: (put: Put) => void): Build {
  const build = new Map<number, string>();
  paint((x, y, z, block) => {
    if (isInside({ x, y, z })) build.set(toIndex({ x, y, z }), letterOf(block));
  });
  return build;
}

function island(put: Put, radius: number, top: BlockName) {
  for (let x = 0; x < SIDE; x++) {
    for (let y = 0; y < SIDE; y++) {
      const distance = Math.hypot(x - CENTER, y - CENTER) / radius + (noise(x, y, 4) - 0.5) * 0.15;
      if (distance > 1) continue;
      put(x, y, GROUND, top);
      const depth = Math.round((1 - distance) * 3 + noise(y, x, 4));
      for (let d = 1; d <= depth; d++) put(x, y, GROUND - d, d < 2 ? 'dirt' : 'stone');
    }
  }
}

function tree(put: Put, x: number, y: number, height: number) {
  for (let z = 1; z <= height; z++) put(x, y, GROUND + z, 'log');
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      put(x + dx, y + dy, GROUND + height + 1, 'leaves');
      if (dx * dy === 0) put(x + dx, y + dy, GROUND + height + 2, 'leaves');
    }
  }
}

function stall(put: Put, x: number, y: number, cloth: BlockName) {
  for (const [dx, dy] of [
    [0, 0],
    [3, 0],
    [0, 2],
    [3, 2],
  ] as const) {
    put(x + dx, y + dy, GROUND + 1, 'log');
    put(x + dx, y + dy, GROUND + 2, 'log');
  }
  put(x + 1, y + 2, GROUND + 1, 'planks');
  put(x + 2, y + 2, GROUND + 1, 'lantern');
  for (let dx = 0; dx < 4; dx++) {
    for (let dy = 0; dy < 3; dy++) put(x + dx, y + dy, GROUND + 3, dx % 2 === 0 ? cloth : 'white');
  }
}

export const TEMPLATES: { name: string; build: () => Build }[] = [
  {
    name: 'Premier bloc',
    build: () =>
      draw((put) => {
        put(7, 7, GROUND, 'grass');
      }),
  },
  {
    name: 'Île nue',
    build: () =>
      draw((put) => {
        island(put, 6.4, 'grass');
      }),
  },
  {
    name: 'Petit marché',
    build: () =>
      draw((put) => {
        island(put, 6.9, 'grass');
        stall(put, 2, 5, 'red');
        stall(put, 8, 4, 'blue');
        tree(put, 5, 2, 3);
        tree(put, 9, 10, 2);
      }),
  },
  {
    name: 'Lagon',
    build: () =>
      draw((put) => {
        island(put, 6.9, 'sand');
        for (let x = 0; x < SIDE; x++) {
          for (let y = 0; y < SIDE; y++) {
            if (Math.hypot(x - 8, y - 7) < 2.9) put(x, y, GROUND, 'water');
          }
        }
        tree(put, 3, 6, 4);
        put(6, 11, GROUND + 1, 'lantern');
      }),
  },
];
