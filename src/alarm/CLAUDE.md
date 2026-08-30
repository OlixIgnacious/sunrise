# src/alarm — the alarm engine (highest-risk code)

Makes the device ring even when the app is killed, silent, or Dozing.
Owned by the **alarm-notifee-specialist** subagent. Android-first.

## Rules
- **Android:** `@notifee/react-native` **full-screen intent** + **exact alarm** trigger.
  Sound currently comes from the channel (`sound: 'default'` + `loopSound`), which plays
  on the *notification* stream; a foreground service with `USAGE_ALARM` audio is Phase 4,
  and is what moves it to the alarm volume slider.
- **`bypassDnd` is fixed at channel creation.** Android silently ignores it unless the app
  holds notification-policy access at that moment, and re-creating a channel under the
  same id just un-deletes the old one with its old settings. So: never trust that you got
  the bypass — read the channel back with `getChannel` and check — and when access is
  granted later, re-create under a **new** id (`currentChannelId` carries a generation for
  exactly this). Bumping the generation invalidates any pending notification on the old
  channel, so cancel and re-arm when you do.
- **Reschedule daily:** after each fire (and on app open / background task), schedule the
  next day's `sunrise − offset`. Never rely on OS repeat.
- **Survive reboot:** re-register on `BOOT_COMPLETED`.
- **Beat Doze:** request exact-alarm permission (Android 12+/13+); battery-optimization
  exemption where justified. Verify triggers fire in Doze.
- **Verify on a real dev build / device** — never Expo Go.
- Keep platform code split: `*.android.ts` / `*.ios.ts`. iOS is Phase 5 (best-effort only).

## Public surface (keep stable for callers)
- `scheduleForDate(alarmTime: Date): Promise<void>`
- `cancelAll(): Promise<void>`
- `snooze(minutes: number): Promise<void>`
- `onAlarmFired(cb)` — drives the full-screen ringing route.
