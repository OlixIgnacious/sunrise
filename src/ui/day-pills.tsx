import { StyleSheet, View } from 'react-native';

import { SkyText } from './text';
import { Palette, useSkyTheme } from './theme';

/** Sunday-first, matching `Date.prototype.getDay()`. */
const DAY_INITIALS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;

export type DayPillsProps = {
  /** Day indices the alarm repeats on, 0 = Sunday. */
  active: readonly number[];
};

/** The repeat row: amber filled when the alarm runs that day, glass outline when not. */
export function DayPills({ active }: DayPillsProps) {
  const { glass, text } = useSkyTheme();

  return (
    <View style={styles.row}>
      {DAY_INITIALS.map((initial, day) => {
        const on = active.includes(day);

        return (
          <View
            key={day}
            style={[
              styles.pill,
              on
                ? { backgroundColor: Palette.amber }
                : { backgroundColor: glass.fill, borderColor: glass.stroke, borderWidth: 1 },
            ]}>
            <SkyText variant="labelCaps" color={on ? Palette.onAmber : text.tertiary}>
              {initial}
            </SkyText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  pill: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
