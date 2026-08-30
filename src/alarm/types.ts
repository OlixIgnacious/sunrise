/**
 * The alarm engine's contract. Every platform implementation satisfies this,
 * so callers never branch on `Platform.OS`.
 */

/** Why the alarm can't currently be relied on to fire. */
export type AlarmBlocker =
  /** Notifications are off — nothing can be shown at all. */
  | 'notifications-denied'
  /** Android 12+: no exact-alarm permission, so the OS may defer the trigger. */
  | 'exact-alarm-denied'
  /**
   * Android 10+: the channel asks to bypass Do Not Disturb but the OS is not
   * honouring it, so DND would mute the alarm. Almost always means the user has
   * not granted notification-policy access.
   */
  | 'dnd-access-denied'
  /** The platform can't guarantee an alarm (iOS, web). */
  | 'unsupported-platform';

export type AlarmReadiness = {
  /** True only when the alarm can be expected to fire on time. */
  ready: boolean;
  blockers: AlarmBlocker[];
};

export type AlarmFiredEvent = {
  /** The instant the alarm was scheduled for. */
  scheduledFor: Date;
};

export type AlarmEngine = {
  /**
   * Ask for everything the alarm needs. Safe to call repeatedly; it only
   * prompts for what is still missing.
   */
  requestPermissions(): Promise<AlarmReadiness>;

  /** Check readiness without prompting — for a warning banner on Home. */
  checkReadiness(): Promise<AlarmReadiness>;

  /**
   * Schedule the single next alarm. Replaces any existing one — we only ever
   * hold one pending alarm, and re-schedule after each fire (see the reschedule
   * invariant in this module's CLAUDE.md).
   */
  scheduleForDate(alarmTime: Date): Promise<void>;

  /** Cancel the pending alarm, if any. */
  cancelAll(): Promise<void>;

  /** Re-arm the alarm `minutes` from now. */
  snooze(minutes: number): Promise<void>;

  /** The instant the pending alarm will fire, or null if nothing is armed. */
  getScheduled(): Promise<Date | null>;

  /** Fires when the alarm goes off while the app is running. Returns an unsubscribe. */
  onAlarmFired(callback: (event: AlarmFiredEvent) => void): () => void;
};
