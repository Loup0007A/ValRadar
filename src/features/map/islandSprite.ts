import type { Island } from '@/domain/archipelago';
import { BLOCKS } from '@/components/pixel/blocks';
import {
  noise,
  renderVoxels,
  type BlockStyle,
  type Rgb,
  type Voxel,
} from '@/components/pixel/voxels';
import type { Category } from '@/domain/category';

const CUBE = { halfWidth: 4, height: 4 };
const RADII = [2.1, 2.9, 3.8, 5];
const TREES = [0, 1, 1, 2];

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

function buildVoxels({ size, categories, merchant }: Island, snow: boolean): Voxel[] {
  const seed = Array.from(merchant.name).reduce(
    (sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 997,
    7,
  );
  const radius = RADII[size - 1] ?? 2;
  const reach = Math.ceil(radius);
  const voxels = new Map<string, Voxel>();
  const put = (x: number, y: number, z: number, style: BlockStyle) =>
    voxels.set(`${x},${y},${z}`, { x, y, z, style });

  for (let x = -reach; x <= reach; x++) {
    for (let y = -reach; y <= reach; y++) {
      const distance = Math.hypot(x, y) / radius + (noise(x, y, seed) - 0.5) * 0.25;
      if (distance > 1) continue;
      const depth = 1 + Math.round((1 - distance) * (size + 1) + noise(y, x, seed));
      put(x, y, 0, snow && noise(x, y, seed + 3) > 0.2 ? BLOCKS.snow : BLOCKS.grass);
      for (let d = 1; d <= depth; d++) put(x, y, -d, d < 2 ? BLOCKS.dirt : BLOCKS.stone);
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
    const awning: BlockStyle = {
      top: color,
      side: [color[0] * 0.8, color[1] * 0.8, color[2] * 0.8],
    };
    for (const [dx, dy] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ] as const) {
      put(x + dx, y + dy, 1, dx + dy === 1 ? BLOCKS.lantern : BLOCKS.log);
      put(x + dx, y + dy, 2, dx === 0 ? awning : BLOCKS.white);
    }
  });

  const edge = Math.max(1, Math.floor(radius) - 1);
  [
    [-edge, edge],
    [edge, -edge],
  ]
    .slice(0, TREES[size - 1])
    .forEach(([x = 0, y = 0]) => {
      if (!voxels.has(`${x},${y},0`)) return;
      put(x, y, 1, BLOCKS.log);
      put(x, y, 2, BLOCKS.leaves);
      put(x, y, 3, snow ? { ...BLOCKS.leaves, top: BLOCKS.snow.top } : BLOCKS.leaves);
    });
  return [...voxels.values()];
}

export interface Sprite {
  url: string;
  width: number;
  height: number;
}

/** Dessine l'île au vrai pixel près ; l'agrandissement se fait en CSS. */
export function drawIsland(island: Island, snow: boolean): Sprite | null {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) return null;

  const radius = Math.ceil(RADII[island.size - 1] ?? 2);
  const width = (radius * 2 + 1) * CUBE.halfWidth * 2;
  const top = radius * CUBE.halfWidth + CUBE.height * 4;
  const { image, lowest } = renderVoxels(buildVoxels(island, snow), {
    width,
    height: top + radius * CUBE.halfWidth + CUBE.height * (island.size + 4),
    origin: { x: width / 2, y: top },
    cube: CUBE,
  });
  // Le vide sous l'île éloignerait son nom : on coupe au dernier pixel dessiné.
  canvas.width = width;
  canvas.height = lowest + 1;
  context.putImageData(image, 0, 0);
  return { url: canvas.toDataURL(), width, height: canvas.height };
}
