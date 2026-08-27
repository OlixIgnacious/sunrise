# src/alarm — the alarm engine (highest-risk code)

Makes the device ring even when the app is killed, silent, or Dozing.
Owned by the **alarm-notifee-specialist** subagent. Android-first.

## Rules
- **Android:** `@notifee/react-native` **full-screen intent** + **exact alarm** trigger +
  **foreground service** for looping audio that plays over silent/DND.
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
