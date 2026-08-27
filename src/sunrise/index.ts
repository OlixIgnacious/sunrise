import { addDays } from '@/lib/date';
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

/** The upcoming alarm and the sunrise it precedes. */
export type NextAlarm = {
  sunrise: Date;
  /** sunrise − offset. Always in the future. */
  alarmTime: Date;
  timezone: string | null;
  /** Calendar days ahead of today: 0 = today, 1 = tomorrow. */
  daysAhead: number;
};

/**
 * How far ahead to look for a day that actually has a sunrise. Bounded by the
 * cached batch (16 days) — beyond that we'd be walking on SunCalc alone.
 */
const MAX_LOOKAHEAD_DAYS = 14;

/**
 * Resolve the next alarm that hasn't happened yet.
 *
 * Walks forward from today until it finds a day whose alarm time is still in
 * the future, so neither the sunrise nor the alarm is ever displayed in the
 * past. Two cases push it past today:
 *   - today's sunrise has already happened;
 *   - today's *alarm* has fired but sunrise hasn't landed yet (the offset
 *     window) — that alarm is done, so the next one is tomorrow's.
 * Days with no sunrise at all (polar winter) are skipped rather than treated
 * as failure. Returns null if there is no sunrise within the lookahead.
 */
export async function getNextAlarm(
  coords: Coords,
  offsetMinutes: number,
  now: Date = new Date(),
): Promise<NextAlarm | null> {
  for (let daysAhead = 0; daysAhead < MAX_LOOKAHEAD_DAYS; daysAhead++) {
    const resolved = await getSunriseForDate(addDays(now, daysAhead), coords);
    if (!resolved) continue;

    const alarmTime = new Date(resolved.sunrise.getTime() - offsetMinutes * 60_000);
    if (alarmTime.getTime() > now.getTime()) {
      return { sunrise: resolved.sunrise, alarmTime, timezone: resolved.timezone, daysAhead };
    }
  }

  return null;
}

/** One upcoming day's sunrise, for the forecast list. */
export type UpcomingSunrise = {
  sunrise: Date;
  timezone: string | null;
  /** Calendar days ahead of today: 0 = today, 1 = tomorrow. */
  daysAhead: number;
};

/**
 * The next `count` sunrises that haven't happened yet.
 *
 * Reads the cached batch (or SunCalc) — no network, so opening the forecast
 * never costs a fetch. Days already past and polar days with no sunrise are
 * both skipped, so a short list means "that's all we can see", not an error.
 */
export async function getUpcomingSunrises(
  coords: Coords,
  count = 7,
  now: Date = new Date(),
): Promise<UpcomingSunrise[]> {
  const upcoming: UpcomingSunrise[] = [];

  for (let daysAhead = 0; daysAhead < MAX_LOOKAHEAD_DAYS && upcoming.length < count; daysAhead++) {
    const resolved = await getSunriseForDate(addDays(now, daysAhead), coords);
    if (!resolved) continue;
    if (resolved.sunrise.getTime() <= now.getTime()) continue;

    upcoming.push({ sunrise: resolved.sunrise, timezone: resolved.timezone, daysAhead });
  }

  return upcoming;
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
