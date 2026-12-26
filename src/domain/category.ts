export const CATEGORIES = [
  'Blocs',
  'Bois',
  'Minerais',
  'Plantes',
  'Livres',
  'Potions',
  'Spawners',
  'Clés',
  'Équipement',
  'Divers',
] as const;

export type Category = (typeof CATEGORIES)[number];

/** La première règle qui correspond au matériau l'emporte. */
const RULES: [RegExp, Category][] = [
  [/BOOK/, 'Livres'],
  [/POTION|EXPERIENCE_BOTTLE|DRAGON_BREATH/, 'Potions'],
  [/SPAWNER/, 'Spawners'],
  [/_KEY$|TRIPWIRE_HOOK/, 'Clés'],
  [
    /_(PICKAXE|SHOVEL|HOE|AXE|SWORD|HELMET|CHESTPLATE|LEGGINGS|BOOTS|HORSE_ARMOR)$|^(BOW|CROSSBOW|TRIDENT|MACE|SHIELD|ELYTRA|FISHING_ROD)$/,
    'Équipement',
  ],
  [/_(LOG|WOOD|PLANKS|STEM|HYPHAE)$/, 'Bois'],
  [
    /SAPLING|PROPAGULE|SEEDS|WHEAT|CACTUS|SUGAR_CANE|BAMBOO|FLOWER|ROSE|TULIP|CARROT|POTATO|BEETROOT|MELON|PUMPKIN|KELP|MUSHROOM|NETHER_WART|LEAVES|VINE|APPLE|BERRIES|COCOA/,
    'Plantes',
  ],
  [
    /DIAMOND|EMERALD|_INGOT|_NUGGET|AMETHYST|QUARTZ|LAPIS|REDSTONE|COAL|_ORE$|RAW_|DEBRIS|NETHERITE/,
    'Minerais',
  ],
  [
    /DIRT|STONE|SAND|GRAVEL|CLAY|DEEPSLATE|ANDESITE|DIORITE|GRANITE|TUFF|CALCITE|BASALT|NETHERRACK|SOUL_|OBSIDIAN|PURPUR|PRISMARINE|_BLOCK$|BRICK|TERRACOTTA|CONCRETE|WOOL|GLASS|ICE|SNOW|MOSS|MUD|PODZOL|MYCELIUM/,
    'Blocs',
  ],
];

export function categoryOf(material: string): Category {
  return RULES.find(([pattern]) => pattern.test(material))?.[1] ?? 'Divers';
}
