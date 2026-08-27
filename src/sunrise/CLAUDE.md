# src/sunrise — sunrise computation

Owns all sun-time math. **No network** — everything is local (SunCalc).

## Rules
- Use **SunCalc** (`getTimes(date, lat, lng).sunrise`). Do not add an HTTP dependency.
- Sunrise is a UTC `Date`; always render in the device's local timezone. Handle DST.
- `alarmTime = sunrise − offsetMinutes` (offset default 15, configurable ~5–60).
- Recompute per day — sunrise drifts; never cache across days.

## Edge cases (must handle)
- **Polar day/night:** SunCalc returns `Invalid Date` when the sun doesn't rise/set.
  Detect it and surface a clear "no sunrise today" state — never schedule an alarm at NaN.
- **Significant location change / travel:** recompute against the new coordinates.
- **Date rollover:** compute for the correct local calendar day, not UTC day.

## Public surface (keep stable for callers)
- `getSunriseForDate(date, coords): Date | null`
- `getAlarmTime(date, coords, offsetMinutes): Date | null`
