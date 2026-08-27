import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { useSettings } from '@/settings/store';

import { alarmEngine } from './engine';
import { rearmNextAlarm } from './rearm';
import type { AlarmReadiness } from './types';

export type AlarmSchedulerState = {
  /** The instant the OS is currently holding an alarm for, if any. */
  armedFor: Date | null;
  /** Whether the alarm can actually be expected to fire. */
  readiness: AlarmReadiness | null;
  /** Prompt for anything missing, then re-arm. */
  requestPermissions: () => Promise<void>;
};

/**
 * Keeps the OS-level alarm in sync with the user's settings.
 *
 * Re-arms on mount and whenever the app returns to the foreground. That
 * foreground trigger is doing real work: it is currently the main way the alarm
 * comes back after a device reboot, since Notifee ships no BOOT_COMPLETED
 * receiver and AlarmManager alarms do not survive a restart.
 */
export function useAlarmScheduler(): AlarmSchedulerState {
  const offsetMinutes = useSettings((s) => s.offsetMinutes);
  const alarmEnabled = useSettings((s) => s.alarmEnabled);

  const [armedFor, setArmedFor] = useState<Date | null>(null);
  const [readiness, setReadiness] = useState<AlarmReadiness | null>(null);

  const sync = useCallback(async () => {
    try {
      if (!alarmEnabled) {
        await alarmEngine.cancelAll();
        setArmedFor(null);
      } else {
        setArmedFor(await rearmNextAlarm(offsetMinutes));
      }
      setReadiness(await alarmEngine.checkReadiness());
    } catch {
      // Never let a scheduling failure take the UI down; readiness surfaces it.
      setReadiness(await alarmEngine.checkReadiness().catch(() => null));
    }
  }, [alarmEnabled, offsetMinutes]);

  useEffect(() => {
    sync();
  }, [sync]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') sync();
    });
    return () => sub.remove();
  }, [sync]);

  const requestPermissions = useCallback(async () => {
    setReadiness(await alarmEngine.requestPermissions());
    await sync();
  }, [sync]);

  return { armedFor, readiness, requestPermissions };
}
