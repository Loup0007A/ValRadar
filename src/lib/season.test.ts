import { expect, it } from 'vitest';
import { getSeason } from './season';

it.each([
  [new Date(2026, 10, 30), null],
  [new Date(2026, 11, 1), 'christmas'],
  [new Date(2027, 0, 5), 'christmas'],
  [new Date(2027, 0, 6), null],
  [new Date(2027, 9, 31), 'halloween'],
])('%s donne %s', (date, season) => {
  expect(getSeason(date)).toBe(season);
});
