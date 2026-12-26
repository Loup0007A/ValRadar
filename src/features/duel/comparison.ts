import type { ApiPlayer } from '@/api/schemas';
import { formatDate, formatMoney, formatNumber, formatPlaytime } from '@/lib/format';

export interface ComparisonRow {
  label: string;
  left: string;
  right: string;
  winner: 'left' | 'right' | null;
}

const UNKNOWN = 'Inconnu';

interface Stat {
  label: string;
  value: (player: ApiPlayer) => number | null;
  format: (value: number) => string;
}

const STATS: Stat[] = [
  {
    label: 'Argent',
    value: (player) => player.money,
    format: (money) => formatMoney(Math.round(money)),
  },
  { label: 'Niveau', value: (player) => player.serverlevel, format: formatNumber },
  {
    label: 'Temps de jeu',
    value: (player) => player.playtime.recordedSeconds,
    format: formatPlaytime,
  },
];

export function comparePlayers(left: ApiPlayer, right: ApiPlayer): ComparisonRow[] {
  const stats = STATS.map(({ label, value, format }): ComparisonRow => {
    const a = value(left);
    const b = value(right);
    return {
      label,
      left: a === null ? UNKNOWN : format(a),
      right: b === null ? UNKNOWN : format(b),
      winner: a === null || b === null || a === b ? null : a > b ? 'left' : 'right',
    };
  });
  const describe = (label: string, read: (player: ApiPlayer) => string): ComparisonRow => ({
    label,
    left: read(left),
    right: read(right),
    winner: null,
  });

  return [
    ...stats,
    describe('Guilde', ({ guild }) => (guild ? (guild.name ?? 'Aucune') : UNKNOWN)),
    describe('Première venue', ({ seen }) =>
      seen.firstSeenAt ? formatDate(seen.firstSeenAt) : UNKNOWN),
    describe('Dernière venue', ({ seen }) => {
      if (seen.online) return 'En ligne';
      return seen.lastSeenAt ? formatDate(seen.lastSeenAt) : UNKNOWN;
    }),
  ];
}
