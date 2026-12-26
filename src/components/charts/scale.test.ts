import { expect, it } from 'vitest';
import { niceTicks } from './scale';

it.each([
  [0, 1, [0, 0.5, 1]],
  [92, 150, [80, 100, 120, 140, 160]],
  [150, 150, [150, 200]],
])('gradue de %d à %d', (min, max, ticks) => {
  expect(niceTicks(min, max)).toEqual(ticks);
});
