import { router } from 'expo-router';
import { useEffect } from 'react';

import { alarmEngine } from './engine';

/**
 * Sends the app to the ringing screen when the alarm fires while it is running.
 *
 * This covers the app-in-foreground case only. When the device is locked or the
 * app is killed, it is Android's full-screen intent that launches the activity —
 * that path does not come through here.
 */
export function useAlarmRouting(): void {
  useEffect(() => alarmEngine.onAlarmFired(() => router.navigate('/ringing')), []);
}
