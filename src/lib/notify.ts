export type NotificationState = 'granted' | 'askable' | 'refused';

export function notificationState(): NotificationState {
  if (!('Notification' in window) || Notification.permission === 'denied') return 'refused';
  return Notification.permission === 'granted' ? 'granted' : 'askable';
}

/** À n'appeler qu'à la suite d'un clic : les navigateurs ignorent la demande sinon. */
export async function askForNotifications(): Promise<void> {
  if (notificationState() === 'askable') await Notification.requestPermission();
}

export function notify(title: string, body: string) {
  if (notificationState() !== 'granted') return;
  try {
    new Notification(title, { body, icon: '/icon-192.png' });
  } catch {
    // Chrome sur Android refuse ce type de notification : les pastilles du menu suffisent.
  }
}
