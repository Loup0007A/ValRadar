const PARIS_HOUR = new Intl.DateTimeFormat('fr-FR', {
  hour: 'numeric',
  hourCycle: 'h23',
  timeZone: 'Europe/Paris',
});

export const parisHour = (date: Date | number): number => parseInt(PARIS_HOUR.format(date), 10);

/** Il fait nuit de 19 h à 7 h, heure de Paris. */
export function isNight(date: Date): boolean {
  const hour = parisHour(date);
  return hour >= 19 || hour < 7;
}
