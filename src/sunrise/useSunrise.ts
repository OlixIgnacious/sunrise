import { useCallback, useEffect, useState } from 'react';

import { getCurrentCoords, type Coords } from '@/location';
import { useSettings } from '@/settings/store';
import { refreshSunriseCache } from '@/weather/openMeteo';

import { getNextAlarm } from './index';

export type SunriseStatus =
  | 'loading'
  | 'ready'
  | 'denied' // location permission not granted
  | 'no-sunrise' // polar day/night
  | 'error';

export type SunriseState = {
  status: SunriseStatus;
  coords: Coords | null;
  sunrise: Date | null;
  alarmTime: Date | null;
  /** IANA timezone to display times in; null → use device local (SunCalc fallback). */
  timezone: string | null;
  /** Calendar days ahead the alarm falls on: 0 = today, 1 = tomorrow. */
  daysAhead: number;
  offsetMinutes: number;
  /** True while a cache refresh from Open-Meteo was successful this load. */
  fromCache: boolean;
  reload: () => void;
};

/**
 * Resolves the next alarm that hasn't fired yet and the sunrise it precedes.
 * Best-effort refreshes the Open-Meteo cache, but the alarm still resolves via
 * SunCalc if that fetch fails.
 */
export function useSunrise(): SunriseState {
  const offsetMinutes = useSettings((s) => s.offsetMinutes);
  const [status, setStatus] = useState<SunriseStatus>('loading');
  const [coords, setCoords] = useState<Coords | null>(null);
  const [sunrise, setSunrise] = useState<Date | null>(null);
  const [alarmTime, setAlarmTime] = useState<Date | null>(null);
  const [timezone, setTimezone] = useState<string | null>(null);
  const [daysAhead, setDaysAhead] = useState(0);
  const [fromCache, setFromCache] = useState(false);

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const loc = await getCurrentCoords();
      if (!loc.ok) {
        setStatus(loc.reason === 'denied' ? 'denied' : 'error');
        return;
      }
      setCoords(loc.coords);

      // Best-effort: refresh cached sunrise times (non-fatal on failure).
      try {
        await refreshSunriseCache(loc.coords);
        setFromCache(true);
      } catch {
        setFromCache(false);
      }
    } catch {
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Re-resolve on location or offset change — a bigger offset can push the next
  // alarm onto a different day. `fromCache` re-runs this once the refreshed
  // cache has landed, so we prefer API times over the SunCalc fallback.
  useEffect(() => {
    if (!coords) return;
    let cancelled = false;

    (async () => {
      try {
        const next = await getNextAlarm(coords, offsetMinutes);
        if (cancelled) return;

        setSunrise(next?.sunrise ?? null);
        setAlarmTime(next?.alarmTime ?? null);
        setTimezone(next?.timezone ?? null);
        setDaysAhead(next?.daysAhead ?? 0);
        setStatus(next ? 'ready' : 'no-sunrise');
      } catch {
        if (!cancelled) setStatus('error');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [coords, offsetMinutes, fromCache]);

  return {
    status,
    coords,
    sunrise,
    alarmTime,
    timezone,
    daysAhead,
    offsetMinutes,
    fromCache,
    reload: load,
  };
}
