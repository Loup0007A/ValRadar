import { expect, it } from 'vitest';
import { describeWealth, mostVersatile, rankingsOf } from './boards';

const archive = {
  updatedAt: '2026-12-26T12:00:00Z',
  boards: {
    slimeeco_balance_value: [
      ['Alice', 600],
      ['Bob', 300],
      ['Chloé', 100],
    ] as [string, number][],
    prestige: [
      ['Bob', 9],
      ['Alice', 7],
    ] as [string, number][],
  },
};

it("donne les places d'un joueur et ce qui lui manque pour monter", () => {
  expect(rankingsOf(archive, 'alice')).toMatchObject([
    { label: 'Argent', rank: 1, toNext: null },
    { label: 'Prestige', rank: 2, toNext: 2 },
  ]);
});

it('mesure la concentration des richesses', () => {
  expect(describeWealth(archive)).toEqual({
    total: 1000,
    shares: [
      { count: 1, share: 0.6 },
      { count: 3, share: 1 },
      { count: 10, share: 1 },
    ],
  });
});

it('compte les top 10', () => {
  expect(mostVersatile(archive, 1)).toEqual([{ name: 'Alice', boards: 2 }]);
});
