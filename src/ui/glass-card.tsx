import { StyleSheet, View, type ViewProps } from 'react-native';

import { Layout, Radius, useSkyTheme } from './theme';

export type GlassCardProps = ViewProps & {
  /** `card` for platters, `pill` for compact inline chips. */
  shape?: 'card' | 'pill';
  padded?: boolean;
};

/**
 * A translucent platter that lets the sky show through, defined by a hairline
 * stroke rather than a shadow.
 *
 * Note: this is a tint, not a true backdrop blur — React Native has no
 * cross-platform blur primitive. The mockups' 24px backdrop-blur reads close
 * enough over a smooth gradient; revisit with `expo-glass-effect` if we ever
 * put a card over busy content.
 */
export function GlassCard({ shape = 'card', padded = true, style, ...rest }: GlassCardProps) {
  const { glass } = useSkyTheme();

  return (
    <View
      style={[
        styles.base,
        {
          backgroundColor: glass.fill,
          borderColor: glass.stroke,
          borderRadius: shape === 'pill' ? Radius.pill : Radius.card,
        },
        padded && (shape === 'pill' ? styles.pillPadding : styles.cardPadding),
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: StyleSheet.hairlineWidth * 2,
    overflow: 'hidden',
  },
  cardPadding: {
    padding: Layout.gap,
  },
  pillPadding: {
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
});
