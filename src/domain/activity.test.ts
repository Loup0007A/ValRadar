import { expect, it } from 'vitest';
import { visit as buildVisit } from '@/test/builders';
import { summarizeActivity, type Visit } from './activity';

const NOW = Date.parse('2026-12-26T12:00:00Z');
const DAY = 86_400_000;
const visit = (arrivedDaysAgo: number, seenDaysAgo: number, rest: Partial<Visit> = {}) =>
  buildVisit({
    firstSeen: NOW - arrivedDaysAgo * DAY,
    lastSeen: NOW - seenDaysAgo * DAY,
    ...rest,
  });

it('ne juge un joueur que sur les étapes déjà passées', () => {
  const { retention } = summarizeActivity([visit(10, 0), visit(10, 9.5), visit(2, 0)], NOW, []);
  expect(retention.find(({ day }) => day === 1)).toMatchObject({ count: 2, total: 3 });
  expect(retention.find(({ day }) => day === 7)).toMatchObject({ count: 1, total: 2 });
  expect(retention.find(({ day }) => day === 30)).toMatchObject({ count: 0, total: 0 });
});

it('laisse les anciens hors de la rétention mais les compte dans la présence', () => {
  const summary = summarizeActivity([visit(900, 0.5), visit(900, 45)], NOW, []);
  expect(summary.cohorts).toEqual([]);
  expect(summary.lastSeen.map(({ count }) => count)).toEqual([1, 0, 0, 1]);
});

it('groupe les arrivées par semaine et laisse vides les étapes trop récentes pour tous', () => {
  const [cohort] = summarizeActivity([visit(4, 0), visit(3, 3)], NOW, []).cohorts;
  expect(cohort).toEqual({ week: '2026-12-21', size: 2, retained: [1, 1, null, null, null] });
});

it('remplace le relevé du jour au lieu de le doubler', () => {
  const previous = [
    { date: '2026-12-25', active: 8 },
    { date: '2026-12-26', active: 2 },
  ];
  expect(summarizeActivity([visit(1, 0)], NOW, previous).daily).toEqual([
    { date: '2026-12-25', active: 8 },
    { date: '2026-12-26', active: 1 },
  ]);
});

it('résume temps de jeu, ancienneté et heures de départ', () => {
  const summary = summarizeActivity(
    [
      visit(900, 0, { playtimeHours: 300, isOnline: true }),
      visit(3, 1, { playtimeHours: 2 }),
      visit(3, 1, { playtimeHours: 60 }),
    ],
    NOW,
    [],
  );
  expect(summary.playtime.map(({ count }) => count)).toEqual([1, 0, 1, 1, 0]);
  expect(summary.medianPlaytimeHours).toBe(60);
  expect(summary.activeByYear).toEqual([
    { label: '2024', count: 1 },
    { label: '2026', count: 2 },
  ]);
  // 12 h UTC en décembre, donc 13 h à Paris ; le joueur en ligne ne compte pas.
  expect(summary.leavingHours[13]).toBe(2);
  expect(summary.leavingHours.reduce((a, b) => a + b, 0)).toBe(2);
});
