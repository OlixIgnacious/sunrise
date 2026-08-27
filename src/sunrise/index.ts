import type { Coords } from '@/location';
import { getCachedDay } from '@/weather/openMeteo';

import { getSunriseLocal } from './suncalc';

export { getSunriseLocal } from './suncalc';

/**
 * Sunrise instant plus the IANA timezone it should be displayed in.
 * `timezone` is null for the SunCalc fallback (unknown) — callers then use the
 * device's local timezone, which is correct when the user is at their location.
 */
export type ResolvedSunrise = { sunrise: Date; timezone: string | null };

/**
 * Resolve sunrise for a day, in priority order:
 *   1. cached Open-Meteo value (source of truth, offline-safe, has timezone)
 *   2. local SunCalc fallback (so the alarm never depends on the network)
 * Returns null on polar days with no sunrise.
 */
export async function getSunriseForDate(
  date: Date,
  coords: Coords,
): Promise<ResolvedSunrise | null> {
  const cached = await getCachedDay(date, coords);
  if (cached) return { sunrise: cached.sunrise, timezone: cached.timezone };

  const local = getSunriseLocal(date, coords);
  return local ? { sunrise: local, timezone: null } : null;
}

/** Alarm time = sunrise − offset. Null when there is no sunrise. */
export async function getAlarmTime(
  date: Date,
  coords: Coords,
  offsetMinutes: number,
): Promise<ResolvedSunrise | null> {
  const resolved = await getSunriseForDate(date, coords);
  if (!resolved) return null;
  return {
    sunrise: new Date(resolved.sunrise.getTime() - offsetMinutes * 60_000),
    timezone: resolved.timezone,
  };
}
