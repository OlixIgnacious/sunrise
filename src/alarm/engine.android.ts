import AsyncStorage from '@react-native-async-storage/async-storage';
import { Linking, Platform } from 'react-native';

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

const ALARM_CHANNEL_ID_BASE = 'kukuruku-sunrise-alarm';
/** Stable id — scheduling always replaces the one pending alarm. */
export const ALARM_NOTIFICATION_ID = 'kukuruku-alarm';

/**
 * `bypassDnd` is fixed when a channel is created: Android silently ignores it
 * if the app lacks notification-policy access at that moment, and re-creating
 * the channel under the *same* id just un-deletes the old one with its old
 * settings. So the id carries a generation we can bump to get a genuinely new
 * channel once access is finally granted.
 */
const CHANNEL_GENERATION_KEY = 'kukuruku.alarm.channelGeneration';

/** Android exposes channel DND bypass from API 29. */
const DND_BYPASS_MIN_API = 29;

let cachedGeneration: number | null = null;

async function readGeneration(): Promise<number> {
  if (cachedGeneration !== null) return cachedGeneration;
  const stored = Number(await AsyncStorage.getItem(CHANNEL_GENERATION_KEY));
  cachedGeneration = Number.isInteger(stored) && stored > 0 ? stored : 0;
  return cachedGeneration;
}

async function writeGeneration(generation: number): Promise<void> {
  cachedGeneration = generation;
  await AsyncStorage.setItem(CHANNEL_GENERATION_KEY, String(generation));
}

/** Generation 0 keeps the original id, so existing installs are undisturbed. */
async function currentChannelId(): Promise<string> {
  const generation = await readGeneration();
  return generation === 0 ? ALARM_CHANNEL_ID_BASE : `${ALARM_CHANNEL_ID_BASE}-v${generation + 1}`;
}

/** Carried on the notification so the ringing screen knows what it is showing. */
type AlarmData = { scheduledFor: string };

/**
 * The channel must exist before any notification uses it, and re-creating it is
 * a no-op, so this is safe to call on every schedule.
 *
 * `bypassDnd` is the point of the whole app: an alarm that Do Not Disturb can
 * silence is not an alarm. Android only honours it if the user grants the
 * policy-access exemption, so it is a request, not a guarantee — `readDndBypass`
 * is what checks whether the request was actually honoured.
 */
async function ensureChannel(): Promise<string> {
  const id = await currentChannelId();
  await notifee.createChannel({
    id,
    name: 'Sunrise alarm',
    description: 'The alarm that wakes you before sunrise.',
    importance: AndroidImportance.HIGH,
    visibility: AndroidVisibility.PUBLIC,
    sound: 'default',
    vibration: true,
    bypassDnd: true,
  });
  return id;
}

/**
 * Whether the OS actually granted the bypass we asked for. Reading the channel
 * back is the only way to tell: `createChannel` succeeds either way, so asking
 * for `bypassDnd` and assuming we got it is how an alarm ends up muted by DND
 * with the app still reporting itself ready.
 *
 * Deliberately three-valued. Notifee's channel read-back is implemented in the
 * `notifee-core` AAR, so whether it populates `bypassDnd` cannot be checked
 * from source here — and a missing field must not read as "denied", or the app
 * would show an un-clearable warning and re-create the channel on every tap.
 * An absent field means we do not know, and we stay quiet.
 */
type DndBypass = 'granted' | 'denied' | 'unknown';

async function readDndBypass(): Promise<DndBypass> {
  const channel = await notifee.getChannel(await currentChannelId());
  if (!channel || channel.bypassDnd === undefined) return 'unknown';
  return channel.bypassDnd ? 'granted' : 'denied';
}

/**
 * Re-create the channel under the next generation, for when access was granted
 * *after* the channel was first made. Cancels the pending alarm because it
 * still points at the old channel, which is about to be deleted; the scheduler
 * re-arms on the very next sync.
 */
async function recreateChannelForDnd(): Promise<boolean> {
  const previous = await currentChannelId();
  await writeGeneration((await readGeneration()) + 1);
  await ensureChannel();
  await cancelAll();
  await notifee.deleteChannel(previous).catch(() => {
    // A channel that was never created is not a problem worth surfacing.
  });
  return (await readDndBypass()) !== 'denied';
}

async function readReadiness(): Promise<AlarmReadiness> {
  // Creating the channel is idempotent, and readiness cannot be judged without
  // one to read back.
  await ensureChannel();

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
  // A phone overnight is usually in Do Not Disturb, so an alarm DND can mute is
  // the failure that matters most — and it is invisible until the morning it
  // happens.
  if (
    Number(Platform.Version) >= DND_BYPASS_MIN_API &&
    (await readDndBypass()) === 'denied'
  ) {
    blockers.push('dnd-access-denied');
  }

  return { ready: blockers.length === 0, blockers };
}

/**
 * There is no runtime prompt for notification-policy access, and Notifee has no
 * wrapper for it, so this opens the system screen directly.
 */
async function openDndAccessSettings(): Promise<void> {
  try {
    await Linking.sendIntent('android.settings.NOTIFICATION_POLICY_ACCESS_SETTINGS');
  } catch {
    // Some OEM builds ship without the screen; fall back to the app's own
    // notification settings rather than leaving the user with a dead tap.
    await notifee.openNotificationSettings().catch(() => {});
  }
}

async function requestPermissions(): Promise<AlarmReadiness> {
  await notifee.requestPermission();

  let readiness = await readReadiness();
  if (readiness.blockers.includes('exact-alarm-denied')) {
    // There is no runtime prompt for exact alarms — the user has to toggle it
    // in system settings, so all we can do is take them there.
    await notifee.openAlarmPermissionSettings();
    readiness = await readReadiness();
  }

  if (readiness.blockers.includes('dnd-access-denied')) {
    // Access may already be granted and only the channel stale, so try the free
    // fix before sending the user anywhere.
    if (await recreateChannelForDnd()) return readReadiness();
    await openDndAccessSettings();
    readiness = await readReadiness();
  }

  return readiness;
}

async function scheduleForDate(alarmTime: Date): Promise<void> {
  if (!Number.isFinite(alarmTime.getTime())) {
    throw new Error('scheduleForDate: invalid date');
  }
  if (alarmTime.getTime() <= Date.now()) {
    throw new Error('scheduleForDate: alarm time is in the past');
  }

  const channelId = await ensureChannel();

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
        channelId,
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
