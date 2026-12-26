import type { Island } from '@/domain/archipelago';
import type { Category } from '@/domain/category';

type Rgb = readonly [number, number, number];
type Block = readonly [top: Rgb, side: Rgb];

/** Un cube vu en isométrie, en pixels. */
const HALF_W = 4;
const HALF_H = 2;
const CUBE_H = 4;
const RADII = [2.1, 2.9, 3.8, 5];
const TREES = [0, 1, 1, 2];

const GRASS: Block = [
  [98, 172, 82],
  [122, 90, 58],
];
const SNOW: Block = [
  [226, 238, 241],
  [122, 90, 58],
];
const DIRT: Block = [
  [122, 90, 58],
  [122, 90, 58],
];
const STONE: Block = [
  [125, 133, 132],
  [98, 107, 106],
];
const WOOD: Block = [
  [160, 118, 70],
  [120, 86, 48],
];
const LEAVES: Block = [
  [63, 138, 76],
  [48, 112, 60],
];
const CLOTH: Block = [
  [238, 233, 219],
  [212, 204, 188],
];
const LAMP: Block = [
  [255, 233, 163],
  [255, 201, 90],
];

/** Couleur des étals : on repère d'un coup d'œil ce que vend une île. */
export const CATEGORY_COLORS: Record<Category, Rgb> = {
  Blocs: [150, 158, 154],
  Bois: [176, 122, 66],
  Minerais: [95, 211, 214],
  Plantes: [120, 200, 80],
  Livres: [168, 92, 200],
  Potions: [74, 159, 224],
  Spawners: [45, 150, 90],
  Clés: [238, 191, 63],
  Équipement: [214, 72, 64],
  Divers: [232, 138, 70],
};

const noise = (x: number, y: number, seed: number): number => {
  const value = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return value - Math.floor(value);
};

function buildBlocks({ size, categories, merchant }: Island, snow: boolean) {
  const seed = Array.from(merchant.name).reduce(
    (sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 997,
    7,
  );
  const radius = RADII[size - 1] ?? 2;
  const reach = Math.ceil(radius);
  const blocks = new Map<string, { x: number; y: number; z: number; block: Block }>();
  const put = (x: number, y: number, z: number, block: Block) =>
    blocks.set(`${x},${y},${z}`, { x, y, z, block });

  for (let x = -reach; x <= reach; x++) {
    for (let y = -reach; y <= reach; y++) {
      const distance = Math.hypot(x, y) / radius + (noise(x, y, seed) - 0.5) * 0.25;
      if (distance > 1) continue;
      const depth = 1 + Math.round((1 - distance) * (size + 1) + noise(y, x, seed));
      put(x, y, 0, snow && noise(x, y, seed + 3) > 0.2 ? SNOW : GRASS);
      for (let d = 1; d <= depth; d++) put(x, y, -d, d < 2 ? DIRT : STONE);
    }
  }

  const spots = [
    [[0, 0]],
    [[0, 0]],
    [
      [-1, -2],
      [1, 1],
    ],
    [
      [-3, -1],
      [1, -3],
      [1, 1],
    ],
  ][size - 1];
  spots?.forEach(([x = 0, y = 0], index) => {
    const color = CATEGORY_COLORS[categories[index % categories.length] ?? 'Divers'];
    const awning: Block = [color, [color[0] * 0.8, color[1] * 0.8, color[2] * 0.8]];
    for (const [dx, dy] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ] as const) {
      put(x + dx, y + dy, 1, dx + dy === 1 ? LAMP : WOOD);
      put(x + dx, y + dy, 2, dx === 0 ? awning : CLOTH);
    }
  });

  const edge = Math.max(1, Math.floor(radius) - 1);
  [
    [-edge, edge],
    [edge, -edge],
  ]
    .slice(0, TREES[size - 1])
    .forEach(([x = 0, y = 0]) => {
      if (!blocks.has(`${x},${y},0`)) return;
      put(x, y, 1, WOOD);
      put(x, y, 2, LEAVES);
      put(x, y, 3, snow ? [SNOW[0], LEAVES[1]] : LEAVES);
    });
  return [...blocks.values()].sort((a, b) => a.x + a.y - (b.x + b.y) || a.z - b.z);
}

export interface Sprite {
  url: string;
  width: number;
  height: number;
}

/** Dessine l'île au vrai pixel près ; l'agrandissement se fait en CSS. */
export function drawIsland(island: Island, snow: boolean): Sprite | null {
  const radius = Math.ceil(RADII[island.size - 1] ?? 2);
  const width = (radius * 2 + 1) * HALF_W * 2;
  const top = radius * HALF_H * 2 + CUBE_H * 4;
  const height = top + radius * HALF_H * 2 + CUBE_H * (island.size + 4);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return null;
  const image = context.createImageData(width, height);
  let lowest = 0;

  for (const { x, y, z, block } of buildBlocks(island, snow)) {
    const left = width / 2 + (x - y) * HALF_W - HALF_W;
    const start = top + (x + y) * HALF_H - z * CUBE_H - HALF_H;
    for (let px = 0; px < HALF_W * 2; px++) {
      const slope = Math.floor((px < HALF_W ? px : HALF_W * 2 - 1 - px) / 2) + 1;
      for (let py = HALF_H - slope; py < HALF_H + slope + CUBE_H; py++) {
        const isTop = py < HALF_H + slope;
        const light = block === LAMP ? 1 : isTop ? 0.92 : px < HALF_W ? 0.55 : 0.74;
        const grain = 0.92 + noise(left + px, start + py, 1) * 0.14;
        const at = ((start + py) * width + left + px) * 4;
        block[isTop ? 0 : 1].forEach((channel, c) => {
          image.data[at + c] = channel * light * grain;
        });
        image.data[at + 3] = 255;
        lowest = Math.max(lowest, start + py);
      }
    }
  }
  // Le vide sous l'île éloignerait son nom : on coupe au dernier pixel dessiné.
  canvas.height = lowest + 1;
  context.putImageData(image, 0, 0);
  return { url: canvas.toDataURL(), width, height: canvas.height };
}
