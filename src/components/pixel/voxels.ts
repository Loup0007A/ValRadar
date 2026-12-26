export type Rgb = readonly [number, number, number];

export interface BlockStyle {
  top: Rgb;
  side: Rgb;
  /** Une source de lumière garde sa couleur, et éclaire ses voisins la nuit. */
  glows?: boolean;
}

export interface Voxel {
  x: number;
  y: number;
  z: number;
  style: BlockStyle;
}

const FACES = ['top', 'left', 'right'] as const;
export type Face = (typeof FACES)[number];

/** Direction vers laquelle regarde chaque face visible, et lumière du ciel qu'elle reçoit. */
const FACING = [
  { x: 0, y: 0, z: 1, light: 0.94 },
  { x: 0, y: 1, z: 0, light: 0.55 },
  { x: 1, y: 0, z: 0, light: 0.75 },
];

const DAYLIGHT: Rgb = [1, 1, 1];
const MOONLIGHT: Rgb = [0.4, 0.5, 0.72];
const LAMPLIGHT: Rgb = [1.15, 0.78, 0.4];
/** Au-delà, une lampe de plus ne se verrait pas mais ralentirait le dessin. */
const MAX_LAMPS = 40;
const LAMP_REACH = 7;
/** Plafond commun à toutes les lampes, pour garder les couleurs lisibles. */
const MAX_LAMPLIGHT = 0.6;

/** Dimensions d'un cube isométrique, en pixels. La hauteur d'un losange vaut la moitié de sa largeur. */
export interface CubeSize {
  halfWidth: number;
  height: number;
}

export interface Scene {
  width: number;
  height: number;
  /** Position à l'écran du cube (0, 0, 0). */
  origin: { x: number; y: number };
  cube: CubeSize;
}

export interface Rendering {
  image: ImageData;
  /** Voxel et face visibles à ce pixel, ou null dans le vide. */
  pick: (x: number, y: number) => { voxel: Voxel; face: Face } | null;
  /** Ligne du dernier pixel dessiné. */
  lowest: number;
}

export const noise = (x: number, y: number, seed: number): number => {
  const value = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return value - Math.floor(value);
};

/** Dessine les cubes du fond vers l'avant, au pixel près et sans lissage. */
export function renderVoxels(
  voxels: readonly Voxel[],
  { width, height, origin, cube }: Scene,
  isNight = false,
): Rendering {
  const { halfWidth } = cube;
  const halfHeight = halfWidth / 2;
  const image = new ImageData(width, height);
  const owners = new Int32Array(width * height).fill(-1);
  const sorted = voxels.toSorted((a, b) => a.x + a.y - (b.x + b.y) || a.z - b.z);
  const shade = createShader(sorted, isNight);
  let lowest = 0;

  sorted.forEach((voxel, index) => {
    const { x, y, z } = voxel;
    const colors = shade(voxel);
    const left = origin.x + (x - y) * halfWidth - halfWidth;
    const top = origin.y + (x + y) * halfHeight - z * cube.height - halfHeight;
    for (let px = 0; px < halfWidth * 2; px++) {
      const slope = Math.floor(Math.min(px, halfWidth * 2 - 1 - px) / 2) + 1;
      for (let py = halfHeight - slope; py < halfHeight + slope + cube.height; py++) {
        const [sx, sy] = [left + px, top + py];
        if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue;
        const face = py < halfHeight + slope ? 0 : px < halfWidth ? 1 : 2;
        const color = colors[face];
        if (!color) continue;
        // Un liseré clair sur l'arête du dessus détache chaque cube de son voisin.
        const isEdge = face !== 0 && py === halfHeight + slope;
        const grain = (0.92 + noise(sx, sy, 1) * 0.14) * (isEdge ? 1.12 : 1);
        const at = sy * width + sx;
        image.data[at * 4] = color[0] * grain;
        image.data[at * 4 + 1] = color[1] * grain;
        image.data[at * 4 + 2] = color[2] * grain;
        image.data[at * 4 + 3] = 255;
        owners[at] = index * 3 + face;
        lowest = Math.max(lowest, sy);
      }
    }
  });

  return {
    image,
    lowest,
    pick: (x, y) => {
      if (x < 0 || y < 0 || x >= width || y >= height) return null;
      const owner = owners[Math.floor(y) * width + Math.floor(x)] ?? -1;
      const voxel = sorted[Math.floor(owner / 3)];
      const face = FACES[owner % 3];
      return voxel && face ? { voxel, face } : null;
    },
  };
}

/** Couleur éclairée des trois faces visibles d'un cube : ciel, ombre des voisins, puis lampes. */
function createShader(voxels: readonly Voxel[], isNight: boolean) {
  const occupied = new Set(voxels.map(({ x, y, z }) => `${x},${y},${z}`));
  const has = (x: number, y: number, z: number) => occupied.has(`${x},${y},${z}`);
  const lamps = isNight ? voxels.filter(({ style }) => style.glows).slice(0, MAX_LAMPS) : [];
  const sky = isNight ? MOONLIGHT : DAYLIGHT;

  return ({ x, y, z, style }: Voxel): Rgb[] => {
    // Coins sombres : un cube posé contre un mur ou sous un autre reçoit moins de ciel.
    const shadows = [
      (has(x - 1, y, z + 1) ? 0.84 : 1) * (has(x, y - 1, z + 1) ? 0.84 : 1),
      has(x, y + 1, z - 1) ? 0.88 : 1,
      has(x + 1, y, z - 1) ? 0.88 : 1,
    ];
    return FACING.map((facing, face): Rgb => {
      const color = face === 0 ? style.top : style.side;
      if (style.glows) return color;
      let lamplight = 0;
      for (const lamp of lamps) {
        const [dx, dy, dz] = [lamp.x - x, lamp.y - y, lamp.z - z];
        const distance = Math.hypot(dx, dy, dz);
        const isFacing = dx * facing.x + dy * facing.y + dz * facing.z > 0;
        if (distance < LAMP_REACH) {
          lamplight += (1 - distance / LAMP_REACH) ** 2 * (isFacing ? 1.3 : 0.45);
        }
      }
      const skylight = facing.light * (shadows[face] ?? 1);
      const glow = Math.min(MAX_LAMPLIGHT, lamplight);
      return [
        color[0] * (skylight * sky[0] + glow * LAMPLIGHT[0]),
        color[1] * (skylight * sky[1] + glow * LAMPLIGHT[1]),
        color[2] * (skylight * sky[2] + glow * LAMPLIGHT[2]),
      ];
    });
  };
}
