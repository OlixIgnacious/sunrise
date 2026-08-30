# kukuruku — Project Plan

> **App name:** `kukuruku` (the rooster's crow 🐓) · dir still named `sunrise`
> **Tagline:** *Wake with the sun.*
> **Status:** Phases 0–1 done · Phase 2 (design) largely done → Phase 3 (alarm) next
> **Last updated:** 2026-08-28

## 1. Concept

A sunrise alarm that does more than ring. It **wakes you gently with light and
sound**, greets you with a **weather-aware morning briefing**, and tells you when a
**beautiful sunrise is worth getting up for**. Android-first, iOS-style visual design,
Expo + React Native.

The alarm computes **sunrise for the device's location** and rings a configurable
offset (default 15 min) before it. Weather turns the wake-up from a buzzer into an
experience.

## 2. The four pillars

| # | Pillar | What it is | Data source |
|---|---|---|---|
| 1 | **Sunrise alarm** (core) | Rings a configurable offset before sunrise | **Open-Meteo** (cached) for timing; **SunCalc** offline fallback |
| 2 | **Wake-up light + mood** | Screen simulates a sunrise glow + soundscape while ringing; mood tinted by conditions | on-device (no network) |
| 3 | **Morning briefing** | On wake: temp, conditions, rain, what-to-wear / commute hint | **Open-Meteo** — **live** fetch, cache fallback |
| 4 | **Sunrise quality** | A "worth-catching" score for today's sunrise (pink-sky vs flat-grey) | **Open-Meteo** cloud-cover — **live** today, cached for future days |

**Design principle:** sunrise timing is API-sourced and **cached in a batch** (single
source of truth alongside weather); **local SunCalc is the offline fallback** so the
alarm always fires. The network never sits on the alarm's critical path.

### Why sunrise quality is more than "cloudy = bad"
Colorful sunrises need **mid/high clouds** to catch and scatter light; **low cloud/fog**
kills them. Open-Meteo returns cloud cover split into low/mid/high, so we can predict a
*pink-sky* morning vs a flat-grey one — a real feature no basic alarm has. Quality only
ever **informs**; it never silences the alarm (that would risk oversleeping).

## 3. Decisions (locked)

| Decision | Choice | Notes |
|---|---|---|
| Platforms | **Android first**, iOS later | Android supports a true reliable alarm; iOS is best-effort, later phase |
| Framework | **Expo (custom dev build)** + TypeScript | Not Expo Go — need native modules (Notifee) via config plugins |
| Sunrise timing | **Open-Meteo (cached)**, SunCalc fallback | API is source of truth (batch-cached); local SunCalc guarantees the alarm fires offline |
| Weather | **Open-Meteo** (free, no key) | Temp, precip, sunrise/sunset, cloud cover low/mid/high, 16-day forecast. Cached locally |
| Alarm strength | **Reliably wake the user** | Android: exact alarm + full-screen intent + foreground service + looping sound over silent |
| Design | Google **Stitch** (MCP) → implement | Generate iOS-style mockups, then build them |
| Aesthetic | **Sunrise gradient** | Indigo night → amber/coral dawn, soft glow behind the time; light + dark. Ties to the wake-up-light pillar |

### Platform reality
- **Android (now):** real alarm achievable — `AlarmManager` exact alarms, full-screen
  intent notifications, foreground service, looping audio over silent mode.
- **iOS (later):** Apple forbids third-party apps from guaranteeing an alarm over silent
  mode / Focus. Best-effort = scheduled notifications + custom sound + (optional)
  **Critical Alerts** entitlement (Apple approval) + background-audio keep-alive.

## 4. Tech stack

| Concern | Choice |
|---|---|
| Framework | Expo SDK 57 — custom **dev build** (`expo-dev-client`), TypeScript, New Architecture |
| Navigation | `expo-router` (typed routes) |
| UI / iOS-style | RN core + Apple-HIG-styled components (`expo-native-ui` patterns) |
| Location | `expo-location` (GPS → lat/long) |
| Sunrise timing | **Open-Meteo** (cached) as source of truth; **SunCalc** local fallback |
| Weather | **Open-Meteo** REST (no key) — fetched in a batch, cached; graceful offline fallback |
| Alarm engine | `@notifee/react-native` (full-screen intent, foreground service, looping sound) + `expo-notifications` |
| Wake-up light | Reanimated screen animation + `expo-audio` soundscape |
| Background refresh | `expo-task-manager` + `expo-background-fetch` (daily reschedule + weather refresh) |
| Storage | `expo-secure-store` / AsyncStorage (settings + weather cache) |
| State | Zustand |
| Builds/deploy | EAS Build / Submit (Google Play first) |

### Data architecture — two fetch modes from Open-Meteo

**A. Sunrise/sunset timing → cached ahead (+ SunCalc fallback).**
Batch-fetch sunrise times for ~7–16 days and store locally. The alarm is scheduled from
this cache, so it can be set *in advance* and the **alarm path never touches the
network**. If the cache is missing/stale or we're offline, **SunCalc** computes the time
locally — near-identical value, seamless, alarm always fires.

**B. Today's weather + cloud cover → live network call (cache = offline fallback).**
The morning briefing (pillar 3) and today's sunrise-quality (pillar 4) fetch **live** for
freshness — weather is volatile, so we want *current* conditions at wake, not a days-old
forecast. By wake time the user is usually online; if the live call fails, fall back to
the last cached values or show "unavailable". This never blocks or delays the alarm.

> Future-day sunrise-quality (the forecast screen) uses the cached batch; **today's**
> quality/briefing refresh live.

## 5. Screens

1. **Home / Next Alarm** — sunrise & alarm time, countdown, today's sunrise-quality
   badge, mini weather, enable toggle.
2. **Alarm Ringing** — full-screen sunrise-glow light, soundscape, dismiss / snooze.
3. **Morning briefing** — post-dismiss: conditions, temp, rain, what-to-wear.
4. **Sunrise forecast** — next days' sunrise times + quality scores ("Thu looks great").
5. **Alarm Settings** — offset (default 15, ~5–60), sound, snooze, vibration, repeat days, light/soundscape options.
6. **Location** — auto (GPS) or manual; permission handling.
7. **Onboarding / Permissions** — location, notifications, Android exact-alarm.

## 6. Core logic

1. On app open / daily background task: get location → batch-fetch Open-Meteo **sunrise
   times** for the next days → cache.
2. Resolve sunrise for the day: cached value → **SunCalc fallback** if unavailable.
   `alarmTime = sunrise − offset`.
3. Schedule the alarm (Android: exact alarm + full-screen intent). Auto-reschedule next day.
4. At fire time: ringing screen (light + soundscape) loops until dismissed; snooze = +N min.
5. On dismiss: **live-fetch today's weather** → morning briefing + today's sunrise-quality
   score (fall back to cached values if the live call fails).

## 7. Build phases

- **Phase 0 — Scaffold:** ✅ **DONE** — Expo SDK 57 + `expo-router` (typed routes) + `src/` + nested CLAUDE.md. `expo-doctor` 21/21, `tsc` clean.
- **Phase 1 — Sunrise core:** ✅ **DONE** — location permission → GPS → batch-fetch Open-Meteo sunrise times + cache → resolve sunrise (cache → **SunCalc fallback**) → Home shows sunrise + computed alarm time. `tsc` clean, Android bundle exports. *(No alarm ring yet; not yet run on a device.)*
- **Phase 2 — Design pass:** ⏳ **IN PROGRESS** — Stitch mockups done for 6 of 7 screens in the **sunrise-gradient** aesthetic; mockups + tokens live in `docs/design/`. `src/ui/` now has the visual system (`theme`, `SkyText`, `SkyBackground`, `GlassCard`, `DayPills`) and **Home is rebuilt on it**. All 7 screens are mocked. **Sunrise Forecast is also built** (`src/app/forecast.tsx`, real cached sunrise times, replacing the starter Explore tab); its quality pills wait on Phase 6 data. **Ringing is also built** (`src/app/ringing.tsx`, Phase 3). Remaining: porting Briefing / Settings / Location / Onboarding into screens as their phases land.
- **Phase 3 — Alarm (Android):** ⏳ **IN PROGRESS** — engine in `src/alarm/` (Notifee full-screen intent + `SET_ALARM_CLOCK` exact trigger + readiness blockers, platform-split), ringing screen, dismiss/snooze, daily re-arm. **Verified on an Android 14 emulator:** registers as a real system alarm clock, fires exactly on time, delivers a heads-up notification when unlocked. It *does* ring and loop — sound comes from the channel (`sound: 'default'` + `loopSound`). Do Not Disturb access is now requested and surfaced as a `dnd-access-denied` blocker (**written, not yet tested on a device**). Remaining: `BOOT_COMPLETED` receiver (re-arm currently piggybacks on the app reaching the foreground, so a reboot leaves the alarm unarmed until the app is opened), and a battery-optimisation exemption check. Still unverified: DND bypass, full-screen takeover on a locked screen, Doze, reboot.
- **Phase 4 — Wake-up light + mood:** sunrise-glow ringing screen + soundscape. Includes moving audio off the notification channel to a foreground service with `USAGE_ALARM` attributes, so the alarm follows the **alarm** volume slider rather than the notification one — expo-audio exposes no stream/usage flags, so this needs a local native module.
- **Phase 5 — Weather briefing:** Open-Meteo integration + local cache + morning briefing screen. Graceful offline.
- **Phase 6 — Sunrise quality:** cloud-cover-by-altitude scoring + forecast screen + Home badge.
- **Phase 7 — Background + persistence + polish:** daily reschedule, weather refresh, settings storage, edge cases.
- **Phase 8 — iOS:** notifications + custom sound + Critical Alerts application; document limits.
- **Phase 9 — Ship:** EAS Build → Google Play internal testing → release.

## 8. Known edge cases
- Polar regions where the sun doesn't rise/set on a given day (SunCalc returns invalid).
- Timezone & DST transitions.
- User travels / location changes significantly → recompute sunrise + refetch weather.
- Device reboot → reschedule alarms (Android `BOOT_COMPLETED`).
- Battery optimization / Doze killing the alarm (request exemption).
- Weather fetch fails / offline → alarm unaffected; briefing & quality degrade gracefully.

## 9. Open items
- [x] Final app name: **`kukuruku`**.
- [x] Product vision: four-pillar (alarm + wake-light + briefing + sunrise-quality).
- [x] Weather provider: **Open-Meteo** (no key). Sunrise timing = API-cached, SunCalc fallback.
- [x] Aesthetic direction: **sunrise gradient** (indigo night → amber/coral dawn), light + dark.
- [ ] Sunrise-quality scoring formula (cloud low/mid/high weighting).
- [ ] iOS Critical Alerts entitlement text (Phase 8).
- [ ] Alarm sound + soundscape assets.
- [ ] Stitch design generation per screen.

## 10. Secrets
- **Stitch API key** → gitignored `.mcp.json`. Never commit it.
- **Open-Meteo** needs no key.
