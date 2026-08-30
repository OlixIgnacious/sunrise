# kukuruku (Sunrise Alarm) — Agent Instructions

Root project context for AI agents. Keep this file **lean** — module-specific rules
live in nested `CLAUDE.md` files (loaded on demand when working in that folder).
See `PLAN.md` for the full product plan and phases.

## What this app is

A sunrise alarm with four pillars: **(1)** rings a configurable offset (default 15 min)
before local sunrise, **(2)** wakes you with a sunrise-glow light + soundscape, **(3)** a
weather-aware morning briefing, and **(4)** a sunrise-quality score. Android-first; iOS later.

**Data principle (two fetch modes):**
- **Sunrise timing** → batch-fetched from the API and **cached ahead** (so the alarm is
  scheduled in advance); **SunCalc is the offline fallback**. The alarm path never
  touches live network.
- **Today's weather** (briefing + today's quality) → **live network call** for freshness,
  with the cache as offline fallback. Runs *after* the alarm fires; never blocks it.

See `PLAN.md` §4.

> **⚠️ Expo SDK 57.** Read the exact versioned docs at
> https://docs.expo.dev/versions/v57.0.0/ before writing any code — Expo APIs
> change across SDKs. React Native 0.86, React 19.2, TypeScript 6, expo-router
> with typed routes + React Compiler enabled.

## Stack (source of truth: PLAN.md §3)

- **Expo (custom dev build, not Expo Go)** + **TypeScript** + New Architecture
- **expo-router** (file-based navigation)
- **Open-Meteo** (no-key weather API) for sunrise timing + weather, **cached locally**
- **SunCalc** as the **offline fallback** for sunrise timing
- **@notifee/react-native** + **expo-notifications** for the alarm engine
- **expo-location**, **expo-task-manager** / **expo-background-fetch**
- **Zustand** (client state), **expo-secure-store** / AsyncStorage (persistence + cache)
- **EAS** for builds/deploys (Google Play first)

## Golden rules

1. **Never use Expo Go** for anything alarm/notification-related — always the dev build.
2. **Sunrise timing = API-first, cached, SunCalc fallback.** Read from the local cache
   (batch-fetched from Open-Meteo); if the cache is missing/stale or offline, fall back
   to local SunCalc so the alarm still fires. Never let a network call block the alarm.
3. **Alarms must survive** app-kill, reboot, Doze, **and Do Not Disturb** on Android —
   schedule via native alarm APIs (Notifee full-screen intent + exact alarm), reschedule
   on `BOOT_COMPLETED`. DND is the one that bites silently: asking for `bypassDnd` is not
   getting it (see `src/alarm/CLAUDE.md`). Every such requirement needs a **readiness
   blocker** the UI can surface — an alarm the app believes is armed but the OS will mute
   is worse than one the user knows is broken.
4. **Re-schedule daily** — sunrise drifts; after each fire, schedule the next day.
5. **Handle edge cases:** polar day/night (no sunrise), timezone/DST, location change.
6. **Secrets:** the Stitch API key lives in gitignored `.env` — never commit it.
7. Prefer **Expo Skills** patterns (installed via the `expo` plugin) over ad-hoc setups.

## Conventions

- TypeScript strict. Feature-based folders under `src/` with platform overrides
  (`*.android.ts` / `*.ios.ts`) where behavior diverges.
- React Native core components styled to Apple HIG for the iOS-style look.
- Keep alarm-scheduling logic in one module (`src/alarm/`) — it is the riskiest code.

## Specialized subagents (in `.claude/agents/`)

- **sunrise-mobile-expert** — Expo/React Native architecture, navigation, EAS, performance.
- **alarm-notifee-specialist** — the hard part: reliable alarms, Notifee full-screen
  intents, foreground services, background scheduling, Doze/battery exemptions.

Delegate to these when a task clearly matches; keep the main thread for coordination.

## Skills

The **Expo Skills** plugin (`expo@claude-plugins-official`, enabled in
`.claude/settings.json`) auto-activates known-good Expo patterns: `expo-router`,
`expo-native-ui`, `expo-animation`, `eas-app-stores`, etc. Prefer these over inventing setups.

## Nested CLAUDE.md map

Keep this root lean by placing rules next to the code they govern:

- `src/alarm/CLAUDE.md` — Notifee/exact-alarm gotchas, reschedule invariants, platform splits.
- `src/sunrise/CLAUDE.md` — sunrise timing: cache read + SunCalc fallback, polar/DST edge cases, offset math.
- `src/weather/CLAUDE.md` — Open-Meteo fetch, local cache, sunrise-quality scoring, offline fallback.
- `src/ui/CLAUDE.md` — iOS-style component conventions, theming, Stitch→code workflow.
