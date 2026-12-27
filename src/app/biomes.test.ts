import { expect, it } from 'vitest';
import { biomeOf } from './biomes';

it.each([
  ['/', undefined],
  ['/objets', 'mine'],
  ['/objets/oak_log--buche-de-chene', 'mine'],
  ['/joueurs/Alice', 'village'],
  ['/page-inconnue', 'foret'],
])('%s a pour univers %s', (pathname, biome) => {
  expect(biomeOf(pathname)).toBe(biome);
});
