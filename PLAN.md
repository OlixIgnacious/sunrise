# kukuruku — Sunrise Alarm — Project Plan

> **App name:** `kukuruku` (the rooster's crow 🐓) · dir still named `sunrise`
> **Status:** Planning → Phase 0
> **Last updated:** 2026-08-27

## 1. Concept

A reactive mobile app that computes the **sunrise time for the device's current
location** and rings a **configurable alarm 10–15 minutes before sunrise** (offset
is user-adjustable). iOS-style visual design. Built with Expo + React Native.

## 2. Decisions (locked)

| Decision | Choice | Notes |
|---|---|---|
| Platforms | **Android first**, iOS later | Android supports a true reliable alarm; iOS is best-effort and comes in a later phase |
| Framework | **Expo (custom dev build)** + TypeScript | Not Expo Go — we need native modules (Notifee) via config plugins |
| Sunrise data | **Local computation (SunCalc)** | Offline, free, instant, no API key. Critical for an alarm that must fire without signal |
| Alarm strength | **Reliably wake the user** | On Android: exact alarm + full-screen intent + foreground service + looping sound over silent mode |
| Design | Google **Stitch** (MCP) → implement | Generate iOS-style mockups, then build them |

### The platform reality
- **Android (now):** A real alarm is achievable — `AlarmManager` exact alarms, full-screen
  intent notifications, a foreground service, and looping audio that plays over silent mode.
- **iOS (later):** Apple does **not** let third-party apps guarantee an alarm that overrides
  silent mode / Focus. Best-effort path = scheduled notifications + custom sound + (optional)
  **Critical Alerts** entitlement (requires Apple approval) + a background-audio keep-alive.
  Documented as a limitation when we get there.

## 3. Tech stack

| Concern | Choice |
|---|---|
| Framework | Expo SDK (latest) — custom **dev build** (`expo-dev-client`), TypeScript, New Architecture |
| Navigation | `expo-router` (file-based) |
| UI / iOS-style | React Native core + Apple-HIG-styled components (Expo `expo-native-ui` skill patterns) |
| Location | `expo-location` (GPS → lat/long) |
| Sunrise calc | **SunCalc** (local astronomical math) |
| Alarm engine | `@notifee/react-native` (full-screen intent, foreground service, looping sound) + `expo-notifications` (scheduling) |
| Background refresh | `expo-task-manager` + `expo-background-fetch` (recompute next sunrise daily) |
| Storage | `expo-secure-store` / AsyncStorage |
| State | Zustand |
| Builds/deploy | EAS Build / Submit (Google Play first) |

### Why local sunrise math (not an API)
SunCalc derives sunrise from latitude/longitude + date via standard astronomical formulas —
**offline, free, instant, no key.** Essential for an alarm that must fire with no network.

## 4. Screens

1. **Home / Next Alarm** — "Sunrise 6:42 AM · Alarm 6:27 AM", location, countdown, enable toggle.
2. **Alarm Settings** — offset before sunrise (default 15 min, range ~5–60), sound, snooze, vibration, repeat days.
3. **Location** — auto (GPS) or manual city; permission handling.
4. **Alarm Ringing** — full-screen takeover, dismiss / snooze.
5. **Onboarding / Permissions** — location, notifications, Android exact-alarm permission.

## 5. Alarm logic

1. On app open / daily background task: get location → `SunCalc.getTimes(date, lat, lng).sunrise`.
2. `alarmTime = sunrise − offset`.
3. Schedule (Android: exact alarm + full-screen intent).
4. Auto-reschedule for the next day (sunrise drifts daily).
5. Ringing screen loops sound until dismissed; snooze reschedules +N min.

## 6. Build phases

- **Phase 0 — Scaffold:** ✅ **DONE** — Expo SDK 57 (`create-expo-app`, TS) + `expo-router` (typed routes) + `src/` structure + nested CLAUDE.md files. Deps installed, `expo-doctor` 21/21, `tsc` clean.
- **Phase 1 — Sunrise core:** location permission → GPS → SunCalc → show sunrise + computed alarm time on Home. Pure logic, easy to verify. *(No alarm yet.)*
- **Phase 2 — Design pass:** generate iOS-style screens via Stitch; implement the visual system.
- **Phase 3 — Alarm (Android):** Notifee full-screen intent + exact alarm + looping sound + dismiss/snooze. The reliable path.
- **Phase 4 — Background refresh + persistence + polish:** daily reschedule, settings storage, edge cases (polar day/night, timezone/DST, travel/location change).
- **Phase 5 — iOS (later):** notifications + custom sound + Critical Alerts entitlement application; document limits.
- **Phase 6 — Ship:** EAS Build → Google Play internal testing → release.

## 7. Known edge cases to handle
- Polar regions where the sun doesn't rise/set on a given day.
- Timezone & DST transitions.
- User travels / location changes significantly → recompute.
- Device reboot → reschedule alarms (Android `BOOT_COMPLETED`).
- Battery optimization / Doze mode killing the alarm (request exemption).

## 8. Open items
- [x] Final app name: **`kukuruku`**.
- [ ] iOS Critical Alerts entitlement application text (Phase 5).
- [ ] Alarm sound assets.
- [ ] Stitch design generation for each screen.

## 9. Secrets
- **Stitch API key** lives in a gitignored `.env` (see `.env.example`). Never commit it.
