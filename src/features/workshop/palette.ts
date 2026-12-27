import { BLOCKS, type BlockName } from '@/components/pixel/blocks';
import type { BlockStyle } from '@/components/pixel/voxels';

/** Matériaux Minecraft de chaque bloc, le plus fidèle d'abord ; vide s'il ne se vend pas. */
const MATERIALS: Record<BlockName, string[]> = {
  grass: ['GRASS_BLOCK'],
  snow: ['SNOW_BLOCK'],
  dirt: ['DIRT'],
  stone: ['STONE', 'COBBLESTONE'],
  sand: ['SAND'],
  water: [],
  log: ['OAK_LOG'],
  planks: ['OAK_PLANKS'],
  leaves: ['OAK_LEAVES'],
  brick: ['BRICKS'],
  white: ['WHITE_WOOL', 'WHITE_CONCRETE', 'WHITE_TERRACOTTA'],
  red: ['RED_WOOL', 'RED_CONCRETE', 'RED_TERRACOTTA'],
  blue: ['BLUE_WOOL', 'BLUE_CONCRETE', 'BLUE_TERRACOTTA'],
  yellow: ['YELLOW_WOOL', 'YELLOW_CONCRETE', 'YELLOW_TERRACOTTA'],
  purple: ['PURPLE_WOOL', 'PURPLE_CONCRETE', 'PURPLE_TERRACOTTA'],
  emerald: ['EMERALD_BLOCK'],
  diamond: ['DIAMOND_BLOCK'],
  lantern: ['LANTERN'],
};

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
  materials: readonly string[];
}

const FIRST_LETTER = 'A'.charCodeAt(0);

export const PALETTE: PaletteEntry[] = (Object.keys(NAMES) as BlockName[]).map((block, index) => ({
  letter: String.fromCharCode(FIRST_LETTER + index),
  name: NAMES[block],
  style: BLOCKS[block],
  materials: MATERIALS[block],
}));

export const LETTERS = PALETTE.map(({ letter }) => letter).join('');

const STYLES = new Map(PALETTE.map(({ letter, style }) => [letter, style]));
export const styleOf = (letter: string): BlockStyle => STYLES.get(letter) ?? BLOCKS.stone;

export const letterOf = (block: BlockName): string =>
  PALETTE.find(({ style }) => style === BLOCKS[block])?.letter ?? 'A';
