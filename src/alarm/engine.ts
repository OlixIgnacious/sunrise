import type { AlarmEngine, AlarmFiredEvent, AlarmReadiness } from './types';

/**
 * Fallback engine for platforms with no alarm support — in practice the web
 * build we use for visual checks.
 *
 * Every method is a safe no-op rather than a throw: the UI should render and be
 * inspectable on web, it just can't ring. `checkReadiness` reports the honest
 * reason so the interface can say so instead of implying an armed alarm.
 *
 * Android lives in `engine.android.ts`; iOS in `engine.ios.ts`.
 */

const unsupported: AlarmReadiness = {
  ready: false,
  blockers: ['unsupported-platform'],
};

export const alarmEngine: AlarmEngine = {
  async requestPermissions() {
    return unsupported;
  },
  async checkReadiness() {
    return unsupported;
  },
  async scheduleForDate(_alarmTime: Date) {
    // no-op
  },
  async cancelAll() {
    // no-op
  },
  async snooze(_minutes: number) {
    // no-op
  },
  async getScheduled() {
    return null;
  },
  onAlarmFired(_callback: (event: AlarmFiredEvent) => void) {
    return () => {};
  },
};
