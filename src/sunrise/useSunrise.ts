import { useCallback, useEffect, useState } from 'react';

import { getCurrentCoords, type Coords } from '@/location';
import { useSettings } from '@/settings/store';
import { refreshSunriseCache } from '@/weather/openMeteo';

import { getSunriseForDate } from './index';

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
  offsetMinutes: number;
  /** True while a cache refresh from Open-Meteo was successful this load. */
  fromCache: boolean;
  reload: () => void;
};

/**
 * Resolves today's sunrise for the device's location and the computed alarm
 * time (sunrise − offset). Best-effort refreshes the Open-Meteo cache, but the
 * alarm time still resolves via SunCalc if that fetch fails.
 */
export function useSunrise(): SunriseState {
  const offsetMinutes = useSettings((s) => s.offsetMinutes);
  const [status, setStatus] = useState<SunriseStatus>('loading');
  const [coords, setCoords] = useState<Coords | null>(null);
  const [sunrise, setSunrise] = useState<Date | null>(null);
  const [timezone, setTimezone] = useState<string | null>(null);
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
      let refreshed = false;
      try {
        await refreshSunriseCache(loc.coords);
        refreshed = true;
      } catch {
        refreshed = false;
      }
      setFromCache(refreshed);

      const sr = await getSunriseForDate(new Date(), loc.coords);
      if (!sr) {
        setStatus('no-sunrise');
        return;
      }
      setSunrise(sr.sunrise);
      setTimezone(sr.timezone);
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const alarmTime = sunrise
    ? new Date(sunrise.getTime() - offsetMinutes * 60_000)
    : null;

  return {
    status,
    coords,
    sunrise,
    alarmTime,
    timezone,
    offsetMinutes,
    fromCache,
    reload: load,
  };
}
