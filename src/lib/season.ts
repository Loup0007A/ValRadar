export type Season = 'christmas' | 'halloween';

export function getSeason(date: Date): Season | null {
  const day = (date.getMonth() + 1) * 100 + date.getDate();
  if (day >= 1201 || day <= 105) return 'christmas';
  if (day >= 1015 && day <= 1102) return 'halloween';
  return null;
}
