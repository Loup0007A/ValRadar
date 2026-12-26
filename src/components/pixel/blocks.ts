import type { BlockStyle, Rgb } from './voxels';

const plain = (color: Rgb): BlockStyle => ({ top: color, side: color });

/** Blocs communs à la carte et à l'atelier. */
export const BLOCKS = {
  grass: { top: [98, 172, 82], side: [122, 90, 58] },
  snow: { top: [226, 238, 241], side: [122, 90, 58] },
  dirt: plain([122, 90, 58]),
  stone: { top: [125, 133, 132], side: [98, 107, 106] },
  sand: { top: [226, 207, 150], side: [206, 184, 126] },
  water: { top: [64, 140, 196], side: [42, 104, 158] },
  log: { top: [160, 118, 70], side: [112, 80, 46] },
  planks: { top: [196, 152, 94], side: [172, 130, 76] },
  leaves: { top: [63, 138, 76], side: [48, 112, 60] },
  brick: { top: [168, 88, 70], side: [148, 72, 58] },
  white: { top: [238, 233, 219], side: [212, 204, 188] },
  red: { top: [214, 72, 64], side: [178, 54, 48] },
  blue: { top: [74, 130, 210], side: [54, 102, 172] },
  yellow: { top: [240, 196, 70], side: [210, 164, 48] },
  purple: { top: [168, 92, 200], side: [136, 68, 166] },
  emerald: { top: [80, 214, 142], side: [48, 176, 108] },
  diamond: { top: [128, 226, 228], side: [88, 190, 198] },
  lantern: { top: [255, 233, 163], side: [255, 201, 90], glows: true },
} satisfies Record<string, BlockStyle>;

export type BlockName = keyof typeof BLOCKS;
