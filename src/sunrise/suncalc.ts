import * as SunCalc from 'suncalc';

import type { Coords } from '@/location';

/**
 * Offline fallback: compute sunrise locally from lat/long + date.
 * Returns null on polar days where the sun doesn't rise (SunCalc yields NaN).
 */
export function getSunriseLocal(date: Date, coords: Coords): Date | null {
  const { sunrise } = SunCalc.getTimes(
    date,
    coords.latitude,
    coords.longitude,
  );
  return sunrise instanceof Date && !Number.isNaN(sunrise.getTime())
    ? sunrise
    : null;
}
