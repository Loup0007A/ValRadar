import { categoryOf, type Category } from '@/domain/category';
import { categoryColor } from './categoryColors';
import { PixelIcon } from './PixelIcon';
import styles from './PixelIcon.module.css';
import type { SpriteName } from './sprites';

const CATEGORY_SPRITES: Record<Category, SpriteName> = {
  Blocs: 'block',
  Bois: 'log',
  Minerais: 'gem',
  Plantes: 'plant',
  Livres: 'book',
  Potions: 'potion',
  Spawners: 'spawner',
  Clés: 'key',
  Équipement: 'armor',
  Divers: 'bag',
};

/** Précisions là où un dessin plus juste que celui de la catégorie existe. */
const SPRITE_RULES: [RegExp, SpriteName][] = [
  [/_ORE$/, 'ore'],
  [/_INGOT$|_NUGGET$/, 'ingot'],
  [/_BLOCK$/, 'block'],
  [/_(PICKAXE|SHOVEL|HOE|AXE)$/, 'tool'],
  [/SWORD|BOW$|TRIDENT|MACE/, 'sword'],
];

const COLOR_RULES: [RegExp, string][] = [
  [/DARK_OAK/, '#5a3f22'],
  [/SPRUCE/, '#7d5a34'],
  [/BIRCH/, '#d9cb95'],
  [/JUNGLE/, '#b07a52'],
  [/ACACIA/, '#c2683a'],
  [/MANGROVE/, '#8c3f3a'],
  [/CHERRY/, '#e3a5b5'],
  [/CRIMSON/, '#94415c'],
  [/WARPED/, '#3f9b91'],
  [/OAK/, '#a9824d'],
  [/RED_SAND/, '#c56f33'],
  [/SOUL_/, '#67503f'],
  [/SAND/, '#dccb95'],
  [/NETHERRACK|NETHER_BRICK|NETHER_WART/, '#8a3a3a'],
  [/NETHERITE|DEEPSLATE|COAL|OBSIDIAN/, '#5b5560'],
  [/DIAMOND/, '#5fd3d6'],
  [/EMERALD/, '#3fc878'],
  [/GOLD|TOTEM|GLOWSTONE/, '#eebf3f'],
  [/COPPER/, '#cf7a52'],
  [/IRON|QUARTZ|BONE|SNOW|CALCITE|DIORITE|PAPER/, '#d3d6d0'],
  [/LAPIS/, '#3f66c4'],
  [/REDSTONE|APPLE|ROSE|FIREWORK|TNT/, '#d2473d'],
  [/AMETHYST|PURPUR|CHORUS|DRAGON/, '#a876d6'],
  [/ENCHANTED_BOOK/, '#9a4fb8'],
  [/EXPERIENCE/, '#a5dc4c'],
  [/BOOK/, '#8f5a33'],
  [/POTION/, '#4a9fe0'],
  [/SPAWNER/, '#5ab36a'],
  [/KEY|TRIPWIRE/, '#e8b53d'],
  [/DIRT|MUD|PODZOL|LEATHER|STICK/, '#8b6340'],
  [/GRAVEL|STONE|ANDESITE|TUFF|BASALT|CLAY/, '#8c9490'],
  [/WHEAT|POTATO|HAY/, '#d9b64e'],
  [/CARROT|PUMPKIN/, '#e58a32'],
];

function spriteOf(material: string): SpriteName {
  return (
    SPRITE_RULES.find(([pattern]) => pattern.test(material))?.[1] ??
    CATEGORY_SPRITES[categoryOf(material)]
  );
}

function colorOf(material: string): string {
  const fallback = categoryOf(material) === 'Plantes' ? '#57a84a' : '#b58d5b';
  return COLOR_RULES.find(([pattern]) => pattern.test(material))?.[1] ?? fallback;
}

/** Le dessin seul, sans sa case. */
export function ItemSprite({ material, size }: { material: string; size: number }) {
  return <PixelIcon name={spriteOf(material)} color={colorOf(material)} size={size} />;
}

export function ItemIcon({ material, large = false }: { material: string; large?: boolean }) {
  return (
    <span
      className={`${styles.slot} ${large ? styles.large : ''}`}
      style={{ '--tone': categoryColor(categoryOf(material)) }}
    >
      <ItemSprite material={material} size={large ? 72 : 36} />
    </span>
  );
}
