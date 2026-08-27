import type { AlarmEngine, AlarmFiredEvent, AlarmReadiness } from './types';

/**
 * iOS placeholder — Phase 8.
 *
 * Apple does not let a third-party app guarantee an alarm over silent mode or a
 * Focus, so there is no iOS equivalent of the Android path. The eventual
 * implementation is best-effort: scheduled notifications with a custom sound,
 * optionally a Critical Alerts entitlement (which needs Apple's approval), plus
 * a background-audio keep-alive.
 *
 * Until then this reports `unsupported-platform` honestly rather than pretending
 * to arm an alarm that would never ring.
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
    // no-op until Phase 8
  },
  async cancelAll() {
    // no-op until Phase 8
  },
  async snooze(_minutes: number) {
    // no-op until Phase 8
  },
  async getScheduled() {
    return null;
  },
  onAlarmFired(_callback: (event: AlarmFiredEvent) => void) {
    return () => {};
  },
};
