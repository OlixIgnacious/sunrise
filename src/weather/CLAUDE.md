# src/weather — Open-Meteo fetch, cache, sunrise quality

Owns all network weather. Provides sunrise timing (source of truth), the morning
briefing data, and the sunrise-quality score. Everything is **cached locally** and
**degrades gracefully** — the weather layer must never block the alarm.

## Provider: Open-Meteo (no API key)
- Daily: `sunrise`, `sunset`, temp min/max, precipitation.
- Hourly: `temperature_2m`, `precipitation`, `cloud_cover`, `cloud_cover_low/mid/high`.
- Forecast horizon: up to 16 days. Pass `latitude`, `longitude`, `timezone=auto`.

## Two fetch modes (important)
- **Batch/ahead → cached:** sunrise/sunset times for ~7–16 days. Used to schedule the
  alarm *in advance*. The alarm path reads only this cache (or SunCalc) — **never live
  network**. Refresh opportunistically (app open, daily task, location change).
- **Live → on demand:** today's weather + cloud cover for the **briefing** and **today's
  sunrise-quality**. Fetch **fresh** when displaying (weather is volatile). Fall back to
  the last cached values if offline. This runs *after* the alarm has fired — it must
  never block or delay the alarm.

## Rules
- Keep the two modes separate in code — do not let the live briefing fetch sit on the
  alarm-scheduling path.
- Cache is keyed by rounded coordinates + day; invalidate on significant location change.
- **Day keys are the calendar day *at the location*, never the device's.** Open-Meteo's
  `daily.time` comes back in the location's zone (`timezone=auto`), so reads must use
  `dateKeyInZone(date, cache.timezone)`. Keying by device day silently returns the wrong
  day's sunrise whenever the user and the location straddle a date boundary — e.g. a
  device on IST at 02:00 is a day ahead of a Los Angeles location.
- On any failure: sunrise timing falls back to SunCalc (see `src/sunrise`); briefing/
  quality show last-known or "unavailable" — never throw, never miss an alarm.
- Future-day quality (forecast screen) = cached batch; **today's** quality = live.

## Sunrise-quality scoring (informs only — never silences the alarm)
- Look at cloud cover **around the sunrise hour**, split by altitude:
  - **mid/high clouds** → catch and scatter light → *better* colour (pink/orange sky).
  - **low cloud / fog** → blocks the horizon → *worse*.
- Produce a 0–100 score + label (e.g. "Great", "Decent", "Flat"). Keep the weighting
  formula in one place; tune it later. Document assumptions.

## Public surface (keep stable for callers)
- `refreshSunriseCache(coords): Promise<void>`        // batch sunrise times + tz → cache (for scheduling)
- `getCachedDay(date, coords): Promise<CachedDay | null>`  // { sunrise: Date, timezone } — cache read
- `fetchTodayWeather(coords): Promise<Briefing>`      // LIVE call, cache fallback (briefing) — Phase 5
- `getSunriseQuality(date, coords): Promise<QualityScore | null>`  // live today / cached future — Phase 6
- `getBriefing(date, coords): Briefing | null`        // last cached (offline fallback) — Phase 5

The cache stores the location's **IANA timezone** so sunrise renders in the location's
local wall-clock time (correct at home and when traveling).
