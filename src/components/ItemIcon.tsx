import {
  BookOpen,
  Box,
  FlaskConical,
  Gem,
  Grid3x3,
  Key,
  Pickaxe,
  Shield,
  Sprout,
  Sword,
  TreePine,
  type LucideIcon,
} from 'lucide-react';
import styles from './ItemIcon.module.css';

/** La première règle qui correspond au matériau l'emporte. */
const RULES: [RegExp, LucideIcon][] = [
  [/BOOK/, BookOpen],
  [/POTION|BOTTLE|BREATH/, FlaskConical],
  [/SPAWNER/, Grid3x3],
  [/_KEY|TRIPWIRE_HOOK/, Key],
  [/_(PICKAXE|SHOVEL|HOE|AXE)$/, Pickaxe],
  [/SWORD|BOW|TRIDENT|MACE/, Sword],
  [/_(HELMET|CHESTPLATE|LEGGINGS|BOOTS)$|SHIELD|ELYTRA/, Shield],
  [/_(LOG|WOOD|PLANKS|STEM)$/, TreePine],
  [/SAPLING|SEEDS|WHEAT|CACTUS|SUGAR_CANE|BAMBOO|FLOWER|ROSE|CARROT|POTATO/, Sprout],
  [/DIAMOND|EMERALD|INGOT|AMETHYST|QUARTZ|LAPIS|REDSTONE|_ORE$/, Gem],
];

export function ItemIcon({ material }: { material: string }) {
  const Icon = RULES.find(([pattern]) => pattern.test(material))?.[1] ?? Box;
  return (
    <span className={styles.icon} aria-hidden>
      <Icon size={20} />
    </span>
  );
}
