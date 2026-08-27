import { create } from 'zustand';

/** Minutes before sunrise that the alarm should ring. */
export const DEFAULT_OFFSET_MINUTES = 15;
export const MIN_OFFSET_MINUTES = 5;
export const MAX_OFFSET_MINUTES = 60;

type SettingsState = {
  offsetMinutes: number;
  setOffsetMinutes: (n: number) => void;
};

export const useSettings = create<SettingsState>((set) => ({
  offsetMinutes: DEFAULT_OFFSET_MINUTES,
  setOffsetMinutes: (n) =>
    set({
      offsetMinutes: Math.min(
        MAX_OFFSET_MINUTES,
        Math.max(MIN_OFFSET_MINUTES, Math.round(n)),
      ),
    }),
}));
