import { BLOCKS, type BlockName } from '@/components/pixel/blocks';
import type { BlockStyle } from '@/components/pixel/voxels';

const NAMES: Record<BlockName, string> = {
  grass: 'Herbe',
  snow: 'Neige',
  dirt: 'Terre',
  stone: 'Pierre',
  sand: 'Sable',
  water: 'Eau',
  log: 'Tronc',
  planks: 'Planches',
  leaves: 'Feuilles',
  brick: 'Brique',
  white: 'Blanc',
  red: 'Rouge',
  blue: 'Bleu',
  yellow: 'Jaune',
  purple: 'Violet',
  emerald: 'Émeraude',
  diamond: 'Diamant',
  lantern: 'Lanterne',
};

export interface PaletteEntry {
  /** Lettre du bloc dans les liens de partage : ne jamais changer l'ordre, seulement ajouter à la fin. */
  letter: string;
  name: string;
  style: BlockStyle;
}

const FIRST_LETTER = 'A'.charCodeAt(0);

export const PALETTE: PaletteEntry[] = (Object.keys(NAMES) as BlockName[]).map((block, index) => ({
  letter: String.fromCharCode(FIRST_LETTER + index),
  name: NAMES[block],
  style: BLOCKS[block],
}));

export const LETTERS = PALETTE.map(({ letter }) => letter).join('');

const STYLES = new Map(PALETTE.map(({ letter, style }) => [letter, style]));
export const styleOf = (letter: string): BlockStyle => STYLES.get(letter) ?? BLOCKS.stone;

export const letterOf = (block: BlockName): string =>
  PALETTE.find(({ style }) => style === BLOCKS[block])?.letter ?? 'A';
