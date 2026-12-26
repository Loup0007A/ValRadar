import {
  renderVoxels,
  type BlockStyle,
  type Face,
  type Rendering,
  type Rgb,
  type Scene,
  type Voxel,
} from '@/components/pixel/voxels';
import { LAYERS, rotate, SIDE, toCell, toIndex, type Build, type Cell } from '@/domain/workshop';
import { styleOf } from './palette';

const CUBE = { halfWidth: 8, height: 8 };
export const SCENE: Scene = {
  width: SIDE * CUBE.halfWidth * 2,
  height: SIDE * CUBE.halfWidth + LAYERS * CUBE.height + CUBE.height,
  origin: { x: SIDE * CUBE.halfWidth, y: LAYERS * CUBE.height + CUBE.halfWidth / 2 },
  cube: CUBE,
};

/** Bloc fantôme montré sous le curseur. */
export interface Ghost {
  cell: Cell;
  kind: 'place' | 'erase';
  letter: string;
}

const ERASED: BlockStyle = { top: [255, 120, 104], side: [226, 78, 66] };
const GHOST_LIGHT = 0.35;

/** Un bloc plus clair que nature, pour distinguer ce qui n'est pas encore posé. */
function ghostly({ top, side }: BlockStyle): BlockStyle {
  const lighten = ([r, g, b]: Rgb): Rgb => [
    r + (255 - r) * GHOST_LIGHT,
    g + (255 - g) * GHOST_LIGHT,
    b + (255 - b) * GHOST_LIGHT,
  ];
  return { top: lighten(top), side: lighten(side) };
}

export interface View {
  quarters: number;
  night: boolean;
}

export function renderBuild(
  build: Build,
  { quarters, night }: View,
  ghosts: readonly Ghost[] = [],
): Rendering {
  const voxels = new Map<number, Voxel>(
    [...build].map(([index, letter]) => [
      index,
      { ...rotate(toCell(index), quarters), style: styleOf(letter) },
    ]),
  );
  for (const { cell, kind, letter } of ghosts) {
    const index = toIndex(cell);
    if (kind === 'erase' && !voxels.has(index)) continue;
    const style = kind === 'erase' ? ERASED : ghostly(styleOf(letter));
    voxels.set(index, { ...rotate(cell, quarters), style });
  }
  return renderVoxels([...voxels.values()], SCENE, night);
}

const STEPS: Record<Face, Cell> = {
  top: { x: 0, y: 0, z: 1 },
  left: { x: 0, y: 1, z: 0 },
  right: { x: 1, y: 0, z: 0 },
};

export interface Target {
  /** Bloc visé, ou null si le pointeur est sur le sol. */
  hit: Cell | null;
  /** Case libre où un nouveau bloc se poserait. */
  next: Cell;
}

/** Ce que vise un pixel de la scène, en coordonnées de la construction et non de l'écran. */
export function targetAt(rendering: Rendering, x: number, y: number, quarters: number): Target {
  const picked = rendering.pick(x, y);
  if (!picked) return { hit: null, next: rotate(floorAt(x, y), -quarters) };
  const { voxel, face } = picked;
  const step = STEPS[face];
  return {
    hit: rotate(voxel, -quarters),
    next: rotate({ x: voxel.x + step.x, y: voxel.y + step.y, z: voxel.z + step.z }, -quarters),
  };
}

/** Case du sol (z = 0) sous un pixel. */
function floorAt(x: number, y: number): Cell {
  const across = (x - SCENE.origin.x) / CUBE.halfWidth;
  const down = (y - SCENE.origin.y - CUBE.height) / (CUBE.halfWidth / 2);
  return { x: Math.round((down + across) / 2), y: Math.round((down - across) / 2), z: 0 };
}

/** Quadrillage du sol, dessiné derrière la construction. */
export function drawFloor(context: CanvasRenderingContext2D) {
  const { origin, cube } = SCENE;
  const at = (x: number, y: number) =>
    [
      origin.x + (x - y) * cube.halfWidth,
      origin.y + (x + y - 1) * (cube.halfWidth / 2) + cube.height,
    ] as const;
  context.globalCompositeOperation = 'destination-over';
  context.strokeStyle = 'rgb(160 220 210 / 0.22)';
  context.beginPath();
  for (let line = 0; line <= SIDE; line++) {
    context.moveTo(...at(line, 0));
    context.lineTo(...at(line, SIDE));
    context.moveTo(...at(0, line));
    context.lineTo(...at(SIDE, line));
  }
  context.stroke();
  context.globalCompositeOperation = 'source-over';
}
