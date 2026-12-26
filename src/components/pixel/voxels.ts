export type Rgb = readonly [number, number, number];

export interface BlockStyle {
  top: Rgb;
  side: Rgb;
  /** Une source de lumière garde sa couleur sur toutes ses faces. */
  glows?: boolean;
}

export interface Voxel {
  x: number;
  y: number;
  z: number;
  style: BlockStyle;
}

export type Face = 'top' | 'left' | 'right';
const FACES: readonly Face[] = ['top', 'left', 'right'];
const LIGHT: Record<Face, number> = { top: 0.92, left: 0.55, right: 0.74 };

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
export function renderVoxels(voxels: readonly Voxel[], scene: Scene): Rendering {
  const { width, height, origin, cube } = scene;
  const { halfWidth } = cube;
  const halfHeight = halfWidth / 2;
  const image = new ImageData(width, height);
  const owners = new Int32Array(width * height).fill(-1);
  const sorted = voxels.toSorted((a, b) => a.x + a.y - (b.x + b.y) || a.z - b.z);
  let lowest = 0;

  sorted.forEach(({ x, y, z, style }, index) => {
    const left = origin.x + (x - y) * halfWidth - halfWidth;
    const top = origin.y + (x + y) * halfHeight - z * cube.height - halfHeight;
    for (let px = 0; px < halfWidth * 2; px++) {
      const slope = Math.floor(Math.min(px, halfWidth * 2 - 1 - px) / 2) + 1;
      for (let py = halfHeight - slope; py < halfHeight + slope + cube.height; py++) {
        const [sx, sy] = [left + px, top + py];
        if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue;
        const face = py < halfHeight + slope ? 0 : px < halfWidth ? 1 : 2;
        const light = style.glows ? 1 : LIGHT[FACES[face] ?? 'top'];
        const grain = 0.92 + noise(sx, sy, 1) * 0.14;
        const color = face === 0 ? style.top : style.side;
        const at = sy * width + sx;
        image.data[at * 4] = color[0] * light * grain;
        image.data[at * 4 + 1] = color[1] * light * grain;
        image.data[at * 4 + 2] = color[2] * light * grain;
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
