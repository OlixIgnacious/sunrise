import { create } from 'zustand';

/** Minutes before sunrise that the alarm should ring. */
export const DEFAULT_OFFSET_MINUTES = 15;
export const MIN_OFFSET_MINUTES = 5;
export const MAX_OFFSET_MINUTES = 60;

/** Day indices the alarm repeats on, 0 = Sunday. Weekdays by default. */
export const DEFAULT_REPEAT_DAYS = [1, 2, 3, 4, 5];

type SettingsState = {
  offsetMinutes: number;
  setOffsetMinutes: (n: number) => void;
  alarmEnabled: boolean;
  setAlarmEnabled: (on: boolean) => void;
  repeatDays: number[];
};

export const useSettings = create<SettingsState>((set) => ({
  alarmEnabled: true,
  setAlarmEnabled: (on) => set({ alarmEnabled: on }),
  repeatDays: DEFAULT_REPEAT_DAYS,
  offsetMinutes: DEFAULT_OFFSET_MINUTES,
  setOffsetMinutes: (n) =>
    set({
      offsetMinutes: Math.min(
        MAX_OFFSET_MINUTES,
        Math.max(MIN_OFFSET_MINUTES, Math.round(n)),
      ),
    }),
}));
