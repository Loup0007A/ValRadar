import type { ActivityArchive } from '@/api/archive';
import { median } from './estimate';

const DAY_MS = 86_400_000;
/** Étapes, en jours après l'arrivée, auxquelles on regarde si un joueur est encore revenu. */
const RETENTION_DAYS = [1, 3, 7, 14, 30];
/** Au-delà, on ne connaît plus que les anciens restés actifs : le taux serait trop flatteur. */
const COHORT_WEEKS = 9;

export interface Visit {
  firstSeen: number;
  lastSeen: number;
  isOnline: boolean;
  playtimeHours: number;
  money: number;
}

/** Ne garde que des totaux : aucun pseudo ne sort de cette fonction. */
export function summarizeActivity(
  visits: readonly Visit[],
  now: number,
  previousDaily: ActivityArchive['daily'],
): ActivityArchive {
  const newcomers = visits.filter(
    ({ firstSeen }) => startOfWeek(firstSeen) > startOfWeek(now) - COHORT_WEEKS * 7 * DAY_MS,
  );
  const date = new Date(now).toISOString().slice(0, 10);

  return {
    updatedAt: new Date(now).toISOString(),
    knownPlayers: visits.length,
    lastSeen: countBuckets(visits, LAST_SEEN_DAYS, ({ lastSeen }) => (now - lastSeen) / DAY_MS),
    playtime: countBuckets(visits, PLAYTIME_HOURS, ({ playtimeHours }) => playtimeHours),
    activeByYear: countActiveByYear(visits, now),
    leavingHours: countLeavingHours(visits),
    medianPlaytimeHours: median(visits.map(({ playtimeHours }) => playtimeHours)),
    medianMoney: median(visits.map(({ money }) => money)),
    retention: RETENTION_DAYS.map((day) => ({ day, ...retainedAfter(newcomers, day, now) })),
    cohorts: [...Map.groupBy(newcomers, ({ firstSeen }) => startOfWeek(firstSeen))]
      .sort(([a], [b]) => a - b)
      .map(([week, members]) => ({
        week: new Date(week).toISOString().slice(0, 10),
        size: members.length,
        retained: RETENTION_DAYS.map((day) => {
          const { count, total } = retainedAfter(members, day, now);
          return total === members.length ? count : null;
        }),
      })),
    daily: [
      ...previousDaily.filter((entry) => entry.date !== date),
      { date, active: visits.filter(({ lastSeen }) => now - lastSeen < DAY_MS).length },
    ].slice(-365),
  };
}

/** Parmi les joueurs arrivés depuis assez longtemps, combien sont revenus `day` jours après ou plus. */
function retainedAfter(visits: readonly Visit[], day: number, now: number) {
  const eligible = visits.filter(({ firstSeen }) => now - firstSeen >= day * DAY_MS);
  const retained = eligible.filter(
    ({ firstSeen, lastSeen }) => lastSeen - firstSeen >= day * DAY_MS,
  );
  return { count: retained.length, total: eligible.length };
}

type Steps = readonly (readonly [label: string, below: number])[];

const LAST_SEEN_DAYS: Steps = [
  ['Moins de 24 h', 1],
  ['1 à 7 jours', 7],
  ['7 à 30 jours', 30],
  ['Plus de 30 jours', Infinity],
];
const PLAYTIME_HOURS: Steps = [
  ['Moins de 10 h', 10],
  ['10 à 50 h', 50],
  ['50 à 200 h', 200],
  ['200 à 1 000 h', 1000],
  ['Plus de 1 000 h', Infinity],
];

function countBuckets(visits: readonly Visit[], steps: Steps, value: (visit: Visit) => number) {
  const counts = steps.map(([label]) => ({ label, count: 0 }));
  for (const visit of visits) {
    const bucket = counts[steps.findIndex(([, below]) => value(visit) < below)];
    if (bucket) bucket.count++;
  }
  return counts;
}

function countActiveByYear(visits: readonly Visit[], now: number) {
  const active = visits.filter(({ lastSeen }) => now - lastSeen < 7 * DAY_MS);
  return [...Map.groupBy(active, ({ firstSeen }) => new Date(firstSeen).getUTCFullYear())]
    .sort(([a], [b]) => a - b)
    .map(([year, members]) => ({ label: String(year), count: members.length }));
}

const PARIS_HOUR = new Intl.DateTimeFormat('fr-FR', {
  hour: 'numeric',
  hourCycle: 'h23',
  timeZone: 'Europe/Paris',
});

/** Un joueur en ligne n'est pas encore parti : il ne compte pas. */
function countLeavingHours(visits: readonly Visit[]): number[] {
  const hours = Array<number>(24).fill(0);
  for (const { lastSeen, isOnline } of visits) {
    const hour = parseInt(PARIS_HOUR.format(lastSeen), 10);
    if (!isOnline) hours[hour] = (hours[hour] ?? 0) + 1;
  }
  return hours;
}

/** Lundi à minuit (UTC) de la semaine donnée. */
function startOfWeek(timestamp: number): number {
  const day = Math.floor(timestamp / DAY_MS);
  // Le 1er janvier 1970 était un jeudi.
  return (day - ((day + 3) % 7)) * DAY_MS;
}
