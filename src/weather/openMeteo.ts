import AsyncStorage from '@react-native-async-storage/async-storage';

import { dateKey } from '@/lib/date';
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

type CacheShape = { key: string; days: SunriseDay[]; fetchedAt: number };

/** Fetch a batch of upcoming sunrise/sunset times from Open-Meteo (no API key). */
export async function fetchSunriseBatch(
  coords: Coords,
  days = DEFAULT_DAYS,
): Promise<SunriseDay[]> {
  const url =
    `${BASE}?latitude=${coords.latitude}&longitude=${coords.longitude}` +
    `&daily=sunrise,sunset&timezone=auto&forecast_days=${days}`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
  const json = await res.json();

  const offsetMs = (json.utc_offset_seconds ?? 0) * 1000;
  const dates: string[] = json.daily?.time ?? [];
  const sunrises: string[] = json.daily?.sunrise ?? [];
  const sunsets: string[] = json.daily?.sunset ?? [];

  return dates
    .map((date, i) => ({
      date,
      sunriseMs: isoLocalToMs(sunrises[i], offsetMs),
      sunsetMs: isoLocalToMs(sunsets[i], offsetMs),
    }))
    .filter((d) => Number.isFinite(d.sunriseMs));
}

/**
 * Batch mode: fetch upcoming sunrise times and cache them locally so the alarm
 * can be scheduled ahead without a live network call. Throws on network error
 * — callers treat that as non-fatal (SunCalc fallback covers the alarm).
 */
export async function refreshSunriseCache(coords: Coords): Promise<void> {
  const days = await fetchSunriseBatch(coords);
  const payload: CacheShape = {
    key: coordKey(coords),
    days,
    fetchedAt: Date.now(),
  };
  await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(payload));
}

/** Read the cached sunrise for a given day + location, or null if absent. */
export async function getCachedSunrise(
  date: Date,
  coords: Coords,
): Promise<Date | null> {
  const raw = await AsyncStorage.getItem(CACHE_KEY);
  if (!raw) return null;
  try {
    const cache: CacheShape = JSON.parse(raw);
    if (cache.key !== coordKey(coords)) return null; // different location
    const entry = cache.days.find((d) => d.date === dateKey(date));
    return entry ? new Date(entry.sunriseMs) : null;
  } catch {
    return null;
  }
}
