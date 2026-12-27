const LOCALE = 'fr-FR';
const number = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });
const percent = new Intl.NumberFormat(LOCALE, { style: 'percent', maximumFractionDigits: 0 });
const date = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium' });
const time = new Intl.DateTimeFormat(LOCALE, { timeStyle: 'short' });

/** L'espace fine des milliers est presque invisible dans la police du site : on l'élargit. */
export const formatNumber = (value: number): string =>
  number.format(value).replaceAll('\u202f', '\u00a0');
export const formatMoney = (value: number): string => `${formatNumber(value)}\u00a0$`;
const compact = new Intl.NumberFormat(LOCALE, { notation: 'compact', maximumFractionDigits: 1 });
const weekday = new Intl.DateTimeFormat(LOCALE, { weekday: 'long' });
const shortDate = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short' });

/** 1,5 M$ : pour les axes et les totaux, où le détail gêne la lecture. */
export const formatCompactMoney = (value: number): string =>
  value < 10_000
    ? formatMoney(value < 100 ? value : Math.round(value))
    : `${compact.format(value)}\u00a0$`;
export const formatCompact = (value: number): string =>
  value < 100_000 ? formatNumber(value) : compact.format(value);
export const formatShortDate = (date: number | string): string => shortDate.format(new Date(date));
/** « Mardi ». */
export const formatWeekday = (date: Date): string => {
  const name = weekday.format(date);
  return name.charAt(0).toUpperCase() + name.slice(1);
};
export const formatPercent = (value: number): string => percent.format(value);
export const formatDate = (iso: string): string => date.format(new Date(iso));
export const formatTime = (timestamp: number | string): string => time.format(new Date(timestamp));

const relative = new Intl.RelativeTimeFormat(LOCALE, { numeric: 'auto' });
const AGO_STEPS = [
  { unit: 'year', seconds: 31_557_600 },
  { unit: 'month', seconds: 2_629_800 },
  { unit: 'day', seconds: 86_400 },
  { unit: 'hour', seconds: 3_600 },
  { unit: 'minute', seconds: 60 },
] as const;

export function formatAgo(iso: string, now = Date.now()): string {
  const elapsed = Math.max(0, (now - Date.parse(iso)) / 1000);
  const step = AGO_STEPS.find(({ seconds }) => elapsed >= seconds);
  return step ? relative.format(-Math.floor(elapsed / step.seconds), step.unit) : "à l'instant";
}

/** « +12 % » ou « −12 % ». */
export const formatChange = (change: number): string =>
  `${change > 0 ? '+' : '−'}${formatPercent(Math.abs(change))}`;

/** « 12 % de plus » ou « 12 % de moins » que la référence. */
export function formatGap(gap: number, more = 'au-dessus', less = 'en dessous'): string {
  return `${formatPercent(Math.abs(gap))} ${gap > 0 ? more : less}`;
}

export function formatPlaytime(seconds: number): string {
  return `${formatNumber(Math.floor(seconds / 3600))}\u00a0h`;
}

export const formatRank = (rank: number): string => (rank === 1 ? '1er' : `${rank}e`);

export function plural(count: number, singular: string, many = `${singular}s`): string {
  return `${formatNumber(count)}\u00a0${count < 2 ? singular : many}`;
}
