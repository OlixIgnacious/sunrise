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
├── app/            # expo-router screens (typed routes)
├── components/     # shared UI (themed text/view, etc.)
├── hooks/          # color scheme, theme
├── constants/      # theme tokens
├── sunrise/        # sunrise timing: cache read + SunCalc fallback
├── weather/        # Open-Meteo fetch, cache, sunrise-quality scoring
└── ui/             # iOS-style visual system
```

Module-specific guidance lives in nested `CLAUDE.md` files next to the code.

## Status

Phase 1 (sunrise core) in progress. See [`PLAN.md`](./PLAN.md) §7 for the roadmap.
