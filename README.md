# kukuruku 🐓

> **Wake with the sun.**

A sunrise alarm that does more than ring. It wakes you gently with **light and sound**,
greets you with a **weather-aware morning briefing**, and tells you when a **beautiful
sunrise is worth getting up for**.

Built with **Expo (SDK 57) + React Native + TypeScript**. Android-first (iOS later),
iOS-style visual design.

## The four pillars

1. **Sunrise alarm** — rings a configurable offset (default 15 min) before your local
   sunrise. Timing is cached ahead from a weather API, with local **SunCalc** as an
   offline fallback so the alarm never fails.
2. **Wake-up light + mood** — the screen simulates a sunrise glow with a soundscape as it
   rings.
3. **Morning briefing** — on wake, a fresh live look at today's conditions: temperature,
   rain, what to wear.
4. **Sunrise quality** — a "worth-catching" score (pink-sky vs flat-grey) from cloud
   cover split by altitude.

See [`PLAN.md`](./PLAN.md) for the full product plan, architecture, and phase roadmap.

## Data architecture (in brief)

- **Sunrise timing** → batch-fetched from **Open-Meteo** and cached, so the alarm can be
  scheduled in advance without a network call at fire time. **SunCalc** is the offline
  fallback.
- **Today's weather** (briefing + today's sunrise quality) → **live** Open-Meteo call for
  freshness, with the cache as an offline fallback. Never blocks the alarm.

No API keys required — Open-Meteo is free and keyless.

## Getting started

```bash
npm install
npx expo start        # dev server (use a custom dev build, not Expo Go, for alarms)
npm run android       # run on Android
```

> **Note:** Alarm/notification features require a **custom dev build** (`expo-dev-client`),
> not Expo Go.

## Project structure

```
src/
├── app/            # expo-router screens (typed routes): Home, Forecast
├── ui/             # the sunrise-gradient visual system (tokens + primitives)
├── sunrise/        # sunrise timing: cache read + SunCalc fallback
├── weather/        # Open-Meteo fetch, cache, sunrise-quality scoring
├── location/       # GPS + permission handling
├── settings/       # Zustand store (offset, repeat days, alarm on/off)
├── lib/            # date/timezone helpers
├── components/     # shared UI carried over from the Expo template
├── hooks/          # color scheme, theme
└── constants/      # template theme tokens
docs/design/        # Stitch mockups + the design token reference
```

Module-specific guidance lives in nested `CLAUDE.md` files next to the code.

## Design

The look is a **sunrise gradient** — deep indigo night easing to an amber/coral horizon
band low in the frame, with a soft glow behind the big time. Light and dark themes.

[`docs/design/`](./docs/design) holds the mockups for all seven screens plus
[`README.md`](./docs/design/README.md), which is the **source of truth for the tokens**:
gradient stops, accents, the sunrise-quality scale, and the type scale. `src/ui/theme.ts`
is written from that file — screens read tokens, never hardcoded colors.

## Status

- **Phase 0 — Scaffold** ✅
- **Phase 1 — Sunrise core** ✅ — location → cached Open-Meteo sunrise times → SunCalc
  fallback → Home shows the next sunrise and the computed alarm time.
- **Phase 2 — Design pass** ✅ — all seven screens mocked; `src/ui/` visual system built,
  with Home and Forecast running on it.
- **Phase 3 — Alarm engine (Android)** ⏳ — Notifee full-screen intent, exact alarms,
  ringing screen, dismiss/snooze and daily re-arm are in. The alarm registers as a real
  system alarm clock, fires on time, and rings on a loop on an Android 14 emulator.
  Do Not Disturb access is requested and shown as a blocker on Home when it's missing.
  Remaining: a `BOOT_COMPLETED` receiver — until that lands, a reboot leaves the alarm
  unarmed until the app is next opened.

Not yet run on a physical device. Still unverified: the DND bypass, a locked-screen
takeover, Doze, and reboot re-arm. Sound currently plays on the *notification* volume;
moving it to the alarm volume is Phase 4. See [`PLAN.md`](./PLAN.md) §7 for the roadmap.
