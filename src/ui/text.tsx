import { StyleSheet, Text, type TextProps } from 'react-native';

import { useSkyTheme } from './theme';

export type SkyTextVariant =
  /** The hero: extra-light so it reads as light, not as a clock radio. */
  | 'displayTime'
  | 'headlineLg'
  | 'headlineMd'
  | 'body'
  | 'bodySm'
  /** Metadata: "NEXT SUNRISE", "ALARM SET", the AM/PM marker, the brand mark. */
  | 'labelCaps';

export type SkyTextProps = TextProps & {
  variant?: SkyTextVariant;
  /** Hierarchy comes from opacity, not from color noise. */
  tone?: 'primary' | 'secondary' | 'tertiary';
  /** Escape hatch for accent-colored text (quality words, active states). */
  color?: string;
};

export function SkyText({
  style,
  variant = 'body',
  tone = 'primary',
  color,
  ...rest
}: SkyTextProps) {
  const theme = useSkyTheme();

  return <Text style={[{ color: color ?? theme.text[tone] }, styles[variant], style]} {...rest} />;
}

const styles = StyleSheet.create({
  displayTime: {
    fontSize: 88,
    lineHeight: 96,
    fontWeight: '200',
    letterSpacing: -2.6,
    fontVariant: ['tabular-nums'],
  },
  headlineLg: {
    fontSize: 34,
    lineHeight: 41,
    fontWeight: '700',
    letterSpacing: -0.34,
  },
  headlineMd: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '600',
  },
  body: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '400',
  },
  bodySm: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '400',
  },
  labelCaps: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    letterSpacing: 0.96,
    textTransform: 'uppercase',
  },
});
