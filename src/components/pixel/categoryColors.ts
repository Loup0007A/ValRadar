import type { Category } from '@/domain/category';
import type { Rgb } from './voxels';

/** Couleur de chaque catégorie, la même sur la carte, le radar et la météo. */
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

export const categoryColor = (category: Category): string =>
  `rgb(${CATEGORY_COLORS[category].join(' ')})`;
