import { getCurrentCoords } from '@/location';
import { getNextAlarm } from '@/sunrise';

import { alarmEngine } from './engine';

/**
 * Resolve the next un-fired alarm and arm it.
 *
 * This is the single place that turns "when is the next sunrise" into "the OS
 * is holding an alarm". Sunrise drifts daily, so we never use an OS repeat —
 * every fire is followed by a fresh call to this (see the reschedule invariant
 * in this module's CLAUDE.md).
 *
 * Reads only the cached sunrise batch / SunCalc, so it never blocks on network.
 * Returns the armed time, or null if there's nothing to arm (no location, or no
 * sunrise ahead — polar night).
 */
export async function rearmNextAlarm(offsetMinutes: number): Promise<Date | null> {
  const location = await getCurrentCoords();
  if (!location.ok) return null;

  const next = await getNextAlarm(location.coords, offsetMinutes);
  if (!next) {
    await alarmEngine.cancelAll();
    return null;
  }

  await alarmEngine.scheduleForDate(next.alarmTime);
  return next.alarmTime;
}
