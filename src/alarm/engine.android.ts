import notifee, {
  AlarmType,
  AndroidCategory,
  AndroidImportance,
  AndroidNotificationSetting,
  AndroidVisibility,
  AuthorizationStatus,
  EventType,
  TriggerType,
  type TimestampTrigger,
} from '@notifee/react-native';

import type { AlarmBlocker, AlarmEngine, AlarmFiredEvent, AlarmReadiness } from './types';

export const ALARM_CHANNEL_ID = 'kukuruku-sunrise-alarm';
/** Stable id — scheduling always replaces the one pending alarm. */
export const ALARM_NOTIFICATION_ID = 'kukuruku-alarm';

/** Carried on the notification so the ringing screen knows what it is showing. */
type AlarmData = { scheduledFor: string };

/**
 * The channel must exist before any notification uses it, and re-creating it is
 * a no-op, so this is safe to call on every schedule.
 *
 * `bypassDnd` is the point of the whole app: an alarm that Do Not Disturb can
 * silence is not an alarm. Android only honours it if the user grants the
 * policy-access exemption, so it is a request, not a guarantee.
 */
async function ensureChannel(): Promise<void> {
  await notifee.createChannel({
    id: ALARM_CHANNEL_ID,
    name: 'Sunrise alarm',
    description: 'The alarm that wakes you before sunrise.',
    importance: AndroidImportance.HIGH,
    visibility: AndroidVisibility.PUBLIC,
    sound: 'default',
    vibration: true,
    bypassDnd: true,
  });
}

async function readReadiness(): Promise<AlarmReadiness> {
  const settings = await notifee.getNotificationSettings();
  const blockers: AlarmBlocker[] = [];

  if (settings.authorizationStatus !== AuthorizationStatus.AUTHORIZED) {
    blockers.push('notifications-denied');
  }
  // Android 12+ can silently defer inexact alarms into a Doze maintenance
  // window, which for a sunrise alarm means "rings whenever, maybe an hour
  // late". Treat it as a hard blocker rather than a soft warning.
  if (settings.android.alarm === AndroidNotificationSetting.DISABLED) {
    blockers.push('exact-alarm-denied');
  }

  return { ready: blockers.length === 0, blockers };
}

async function requestPermissions(): Promise<AlarmReadiness> {
  await notifee.requestPermission();

  const afterPrompt = await readReadiness();
  if (afterPrompt.blockers.includes('exact-alarm-denied')) {
    // There is no runtime prompt for exact alarms — the user has to toggle it
    // in system settings, so all we can do is take them there.
    await notifee.openAlarmPermissionSettings();
    return readReadiness();
  }

  return afterPrompt;
}

async function scheduleForDate(alarmTime: Date): Promise<void> {
  if (!Number.isFinite(alarmTime.getTime())) {
    throw new Error('scheduleForDate: invalid date');
  }
  if (alarmTime.getTime() <= Date.now()) {
    throw new Error('scheduleForDate: alarm time is in the past');
  }

  await ensureChannel();

  // Deliberately NO cancel-before-create. createTriggerNotification replaces an
  // existing notification with the same id atomically, whereas cancelling first
  // opens a window where AlarmManager still holds the alarm but the payload is
  // gone. Verified on device: re-scheduling ~13s before the fire time left the
  // alarm armed but empty, and it went off silently with
  // "doScheduledWork but no notification data was found".
  const armed = await getScheduled();
  if (armed && armed.getTime() === alarmTime.getTime()) return;

  const trigger: TimestampTrigger = {
    type: TriggerType.TIMESTAMP,
    timestamp: alarmTime.getTime(),
    // SET_ALARM_CLOCK is the strongest guarantee Android offers: it is exempt
    // from Doze deferral and surfaces the system alarm icon. It is also what
    // marks this as a genuine alarm-clock app, which is what justifies holding
    // USE_EXACT_ALARM.
    alarmManager: { type: AlarmType.SET_ALARM_CLOCK },
  };

  const data: AlarmData = { scheduledFor: alarmTime.toISOString() };

  await notifee.createTriggerNotification(
    {
      id: ALARM_NOTIFICATION_ID,
      title: 'Sunrise',
      body: 'Time to get up.',
      data,
      android: {
        channelId: ALARM_CHANNEL_ID,
        category: AndroidCategory.ALARM,
        importance: AndroidImportance.HIGH,
        // Launches the app over the lock screen — this is what turns a
        // notification into an alarm the user actually sees.
        fullScreenAction: { id: 'default', launchActivity: 'default' },
        pressAction: { id: 'default', launchActivity: 'default' },
        // Must not vanish on its own; only an explicit dismiss/snooze ends it.
        autoCancel: false,
        ongoing: true,
        loopSound: true,
      },
    },
    trigger,
  );
}

async function cancelAll(): Promise<void> {
  await notifee.cancelTriggerNotification(ALARM_NOTIFICATION_ID);
  await notifee.cancelAllNotifications([ALARM_NOTIFICATION_ID]);
}

async function snooze(minutes: number): Promise<void> {
  await scheduleForDate(new Date(Date.now() + minutes * 60_000));
}

async function getScheduled(): Promise<Date | null> {
  const ids = await notifee.getTriggerNotificationIds();
  if (!ids.includes(ALARM_NOTIFICATION_ID)) return null;

  const pending = await notifee.getTriggerNotifications();
  const match = pending.find((n) => n.notification.id === ALARM_NOTIFICATION_ID);
  const timestamp =
    match && match.trigger.type === TriggerType.TIMESTAMP ? match.trigger.timestamp : null;

  return typeof timestamp === 'number' ? new Date(timestamp) : null;
}

function onAlarmFired(callback: (event: AlarmFiredEvent) => void): () => void {
  return notifee.onForegroundEvent(({ type, detail }) => {
    if (type !== EventType.DELIVERED && type !== EventType.PRESS) return;
    if (detail.notification?.id !== ALARM_NOTIFICATION_ID) return;

    const raw = (detail.notification.data as AlarmData | undefined)?.scheduledFor;
    callback({ scheduledFor: raw ? new Date(raw) : new Date() });
  });
}

export const alarmEngine: AlarmEngine = {
  requestPermissions,
  checkReadiness: readReadiness,
  scheduleForDate,
  cancelAll,
  snooze,
  getScheduled,
  onAlarmFired,
};
