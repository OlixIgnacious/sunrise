import { useCallback, useEffect, useState } from 'react';

import { getCurrentCoords } from '@/location';

import { getUpcomingSunrises, type UpcomingSunrise } from './index';

export type ForecastStatus = 'loading' | 'ready' | 'denied' | 'empty' | 'error';

export type ForecastState = {
  status: ForecastStatus;
  days: UpcomingSunrise[];
  reload: () => void;
};

/**
 * The upcoming sunrises for the forecast screen.
 *
 * Deliberately cache-only — it does not refresh the Open-Meteo batch. Home
 * already does that on open, and opening a forecast list shouldn't cost a
 * network round trip; if the cache is cold, SunCalc still fills the list.
 */
export function useForecast(count = 7): ForecastState {
  const [status, setStatus] = useState<ForecastStatus>('loading');
  const [days, setDays] = useState<UpcomingSunrise[]>([]);

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const loc = await getCurrentCoords();
      if (!loc.ok) {
        setStatus(loc.reason === 'denied' ? 'denied' : 'error');
        return;
      }

      const upcoming = await getUpcomingSunrises(loc.coords, count);
      setDays(upcoming);
      setStatus(upcoming.length > 0 ? 'ready' : 'empty');
    } catch {
      setStatus('error');
    }
  }, [count]);

  useEffect(() => {
    load();
  }, [load]);

  return { status, days, reload: load };
}
