import type { Coords } from '@/location';
import { getCachedSunrise } from '@/weather/openMeteo';

import { getSunriseLocal } from './suncalc';

export { getSunriseLocal } from './suncalc';

/**
 * Resolve sunrise for a day, in priority order:
 *   1. cached Open-Meteo value (source of truth, offline-safe)
 *   2. local SunCalc fallback (so the alarm never depends on the network)
 * Returns null on polar days with no sunrise.
 */
export async function getSunriseForDate(
  date: Date,
  coords: Coords,
): Promise<Date | null> {
  const cached = await getCachedSunrise(date, coords);
  if (cached) return cached;
  return getSunriseLocal(date, coords);
}

/** Alarm time = sunrise − offset. Null when there is no sunrise. */
export async function getAlarmTime(
  date: Date,
  coords: Coords,
  offsetMinutes: number,
): Promise<Date | null> {
  const sunrise = await getSunriseForDate(date, coords);
  if (!sunrise) return null;
  return new Date(sunrise.getTime() - offsetMinutes * 60_000);
}
