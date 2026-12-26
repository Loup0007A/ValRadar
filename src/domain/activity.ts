import type { ActivityArchive } from '@/api/archive';

const DAY_MS = 86_400_000;
/** Étapes, en jours après l'arrivée, auxquelles on regarde si un joueur est encore revenu. */
const RETENTION_DAYS = [1, 3, 7, 14, 30];
/** Au-delà, on ne connaît plus que les anciens restés actifs : le taux serait trop flatteur. */
const COHORT_WEEKS = 9;

export interface Visit {
  firstSeen: number;
  lastSeen: number;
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
    lastSeen: countLastSeen(visits, now),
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

function countLastSeen(visits: readonly Visit[], now: number): ActivityArchive['lastSeen'] {
  const steps = [
    { label: 'Moins de 24 h', days: 1 },
    { label: '2 à 7 jours', days: 7 },
    { label: '8 à 30 jours', days: 30 },
    { label: 'Plus de 30 jours', days: Infinity },
  ];
  let from = 0;
  return steps.map(({ label, days }) => {
    const count = visits.filter(({ lastSeen }) => {
      const age = Math.max(0, now - lastSeen) / DAY_MS;
      return age >= from && age < days;
    }).length;
    from = days;
    return { label, count };
  });
}

/** Lundi à minuit (UTC) de la semaine donnée. */
function startOfWeek(timestamp: number): number {
  const day = Math.floor(timestamp / DAY_MS);
  // Le 1er janvier 1970 était un jeudi.
  return (day - ((day + 3) % 7)) * DAY_MS;
}
