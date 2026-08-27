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
- `getNextAlarm(coords, offsetMinutes, now?): Promise<NextAlarm | null>`  // **the one UI/scheduling should use**
- `getSunriseForDate(date, coords): Promise<ResolvedSunrise | null>`  // { sunrise, timezone } — cache → fallback
- `getSunriseLocal(date, coords): Date | null`                       // SunCalc only (fallback/tests)
- `getAlarmTime(date, coords, offsetMinutes): Promise<ResolvedSunrise | null>`  // single day, may be in the past

`ResolvedSunrise.timezone` is the location's IANA zone (for display), or `null` on the
SunCalc fallback — callers then format in the device's local timezone.

### Always resolve forward, never "today"
`getSunriseForDate(new Date(), …)` answers *today*, which goes stale the moment today's
sunrise passes — the UI then shows a sunrise and an alarm that already happened.
`getNextAlarm` walks forward (up to 14 days, inside the cached batch) to the first day
whose **alarm time** is still in the future, skipping polar days with no sunrise. Two
things push it past today: today's sunrise has been and gone, or today's alarm has fired
but sunrise hasn't landed yet — that alarm is spent either way. It returns `daysAhead` so
callers can label the day; `null` means no sunrise within the lookahead.

Because the offset can move the alarm onto a different day, **re-resolve when the offset
changes** — don't derive `alarmTime` by subtracting from a cached sunrise.
