/**
 * The alarm engine — the riskiest code in the app.
 *
 * Callers use this module and never touch Notifee directly, so the platform
 * split stays in one place. Metro picks `engine.android.ts` / `engine.ios.ts`
 * per platform; `engine.ts` is the no-op fallback (web).
 */

export { alarmEngine } from './engine';
export type {
  AlarmBlocker,
  AlarmEngine,
  AlarmFiredEvent,
  AlarmReadiness,
} from './types';
