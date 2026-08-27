import AsyncStorage from '@react-native-async-storage/async-storage';

import { dateKeyInZone } from '@/lib/date';
import type { Coords } from '@/location';

/** One day's sun times, stored as absolute epoch milliseconds (UTC instants). */
export type SunriseDay = { date: string; sunriseMs: number; sunsetMs: number };

const BASE = 'https://api.open-meteo.com/v1/forecast';
const CACHE_KEY = 'kukuruku:sunrise-cache:v1';
const DEFAULT_DAYS = 16;

/** Round coords so a small GPS jitter still hits the same cache entry. */
function coordKey(c: Coords): string {
  return `${c.latitude.toFixed(2)},${c.longitude.toFixed(2)}`;
}

/**
 * Open-Meteo returns local wall-clock ISO strings ("2026-08-27T06:12") plus a
 * utc_offset_seconds. Convert to an absolute UTC instant: UTC = local - offset.
 */
function isoLocalToMs(isoLocal: string | undefined, offsetMs: number): number {
  if (!isoLocal) return NaN;
  const withSeconds = isoLocal.length === 16 ? `${isoLocal}:00` : isoLocal;
  return Date.parse(`${withSeconds}Z`) - offsetMs;
}

/** A day's sunrise as an absolute instant, plus the location's IANA timezone. */
export type CachedDay = { sunrise: Date; timezone: string };

type SunriseBatch = { timezone: string; days: SunriseDay[] };
type CacheShape = {
  key: string;
  timezone: string;
  days: SunriseDay[];
  fetchedAt: number;
};

/** Fetch a batch of upcoming sunrise/sunset times from Open-Meteo (no API key). */
export async function fetchSunriseBatch(
  coords: Coords,
  days = DEFAULT_DAYS,
): Promise<SunriseBatch> {
  const url =
    `${BASE}?latitude=${coords.latitude}&longitude=${coords.longitude}` +
    `&daily=sunrise,sunset&timezone=auto&forecast_days=${days}`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
  const json = await res.json();

  const offsetMs = (json.utc_offset_seconds ?? 0) * 1000;
  const timezone: string = json.timezone ?? 'UTC';
  const dates: string[] = json.daily?.time ?? [];
  const sunrises: string[] = json.daily?.sunrise ?? [];
  const sunsets: string[] = json.daily?.sunset ?? [];

  const parsed = dates
    .map((date, i) => ({
      date,
      sunriseMs: isoLocalToMs(sunrises[i], offsetMs),
      sunsetMs: isoLocalToMs(sunsets[i], offsetMs),
    }))
    .filter((d) => Number.isFinite(d.sunriseMs));

  return { timezone, days: parsed };
}

/**
 * Batch mode: fetch upcoming sunrise times and cache them locally so the alarm
 * can be scheduled ahead without a live network call. Throws on network error
 * — callers treat that as non-fatal (SunCalc fallback covers the alarm).
 */
export async function refreshSunriseCache(coords: Coords): Promise<void> {
  const { timezone, days } = await fetchSunriseBatch(coords);
  const payload: CacheShape = {
    key: coordKey(coords),
    timezone,
    days,
    fetchedAt: Date.now(),
  };
  await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(payload));
}

/** Read the cached sunrise + timezone for a given day + location, or null. */
export async function getCachedDay(
  date: Date,
  coords: Coords,
): Promise<CachedDay | null> {
  const raw = await AsyncStorage.getItem(CACHE_KEY);
  if (!raw) return null;
  try {
    const cache: CacheShape = JSON.parse(raw);
    if (cache.key !== coordKey(coords)) return null; // different location
    // Open-Meteo's `daily.time` entries are calendar days *at the location*
    // (timezone=auto), so the lookup key has to be in that zone too.
    const entry = cache.days.find((d) => d.date === dateKeyInZone(date, cache.timezone));
    if (!entry) return null;
    return { sunrise: new Date(entry.sunriseMs), timezone: cache.timezone };
  } catch {
    return null;
  }
}
