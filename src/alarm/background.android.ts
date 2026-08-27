import notifee, { EventType } from '@notifee/react-native';

import { ALARM_NOTIFICATION_ID } from './engine.android';

/**
 * Notifee requires a background event handler to be registered at module scope,
 * before React mounts — without one it logs "no background event handler has
 * been set" and events that arrive while the app is backgrounded or killed are
 * dropped. That is precisely the alarm's normal case, so this is not optional.
 *
 * Dismissing from the notification shade counts as dealing with the alarm, so we
 * clear it. Re-arming tomorrow's alarm deliberately does NOT happen here: this
 * runs in a short-lived headless task, and the next foreground sync handles it.
 */
export function registerBackgroundHandler(): void {
  notifee.onBackgroundEvent(async ({ type, detail }) => {
    if (detail.notification?.id !== ALARM_NOTIFICATION_ID) return;

    if (type === EventType.DISMISSED) {
      await notifee.cancelNotification(ALARM_NOTIFICATION_ID);
    }
  });
}
