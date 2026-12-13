/** Shows a notification: through macOS in the Mac app, through the browser on the web. */
export function notify(title: string, body: string) {
  if (window.desktop) return window.desktop.notify(title, body);
  if ('Notification' in window && Notification.permission === 'granted') new Notification(title, { body });
}

/** The web version has to ask once. The Mac app asks macOS the first time it notifies. */
export function allowNotifications() {
  if (!window.desktop && 'Notification' in window && Notification.permission === 'default') void Notification.requestPermission();
}
