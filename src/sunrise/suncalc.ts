import * as SunCalc from 'suncalc';

import type { Coords } from '@/location';

/**
 * Offline fallback: compute sunrise locally from lat/long + date.
 * Returns null on polar days where the sun doesn't rise (SunCalc yields NaN).
 *
 * The date is anchored to **local noon** before querying. SunCalc keys off the
 * UTC instant, so passing a time near local midnight resolves to the wrong
 * calendar day for locations far from UTC — at UTC+5:30, asking for 00:40 on
 * the 28th returns the 27th's sunrise. That window (local midnight until
 * sunrise) is exactly when an alarm app is doing its work, so the off-by-one
 * would land on the alarm path. Noon is safely inside the right day everywhere.
 */
export function getSunriseLocal(date: Date, coords: Coords): Date | null {
  const localNoon = new Date(date);
  localNoon.setHours(12, 0, 0, 0);

  const { sunrise } = SunCalc.getTimes(
    localNoon,
    coords.latitude,
    coords.longitude,
  );
  return sunrise instanceof Date && !Number.isNaN(sunrise.getTime())
    ? sunrise
    : null;
}
