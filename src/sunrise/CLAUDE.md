# src/sunrise — sunrise timing (API-first, cached, local fallback)

Resolves the sunrise time that drives the alarm. **Never fails** — if the cache/API
is unavailable, local SunCalc guarantees an answer so the alarm still fires.

## Resolution order
1. **Cache** — read today's sunrise from the locally cached Open-Meteo batch (see `src/weather`).
2. **Network** — if cache is missing/stale and online, trigger a refetch (non-blocking).
3. **Fallback** — if still unavailable/offline, compute locally with **SunCalc**.

The API and SunCalc produce near-identical times, so the fallback is seamless.

## Rules
- Sunrise is a UTC `Date`; render in the device's local timezone. Handle DST.
- `alarmTime = sunrise − offsetMinutes` (offset default 15, configurable ~5–60).
- Recompute per day — sunrise drifts; never cache-read across the wrong calendar day.
- The alarm-scheduling path must **never block on the network**. Cache/fallback only.

## Edge cases (must handle)
- **Polar day/night:** both API and SunCalc may report no sunrise. Detect and surface a
  clear "no sunrise today" state — never schedule an alarm at an invalid time.
- **Significant location change / travel:** recompute + trigger a weather refetch.
- **Date rollover:** use the correct local calendar day, not the UTC day.

## Public surface (keep stable for callers)
- `getSunriseForDate(date, coords): Promise<ResolvedSunrise | null>`  // { sunrise, timezone } — cache → fallback
- `getSunriseLocal(date, coords): Date | null`                       // SunCalc only (fallback/tests)
- `getAlarmTime(date, coords, offsetMinutes): Promise<ResolvedSunrise | null>`

`ResolvedSunrise.timezone` is the location's IANA zone (for display), or `null` on the
SunCalc fallback — callers then format in the device's local timezone.
