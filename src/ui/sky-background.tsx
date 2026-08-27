import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View, type ViewProps } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useSkyTheme, type SkyVariant } from './theme';

export type SkyBackgroundProps = ViewProps & {
  /**
   * The radial glow that pools behind the hero time. Turn it off on screens
   * with no hero (dense list screens), where it only muddies the content.
   */
  glow?: boolean;
  /** `ringing` swaps in the bright wake-up-light sky. */
  variant?: SkyVariant;
};

/**
 * The full-bleed sky every screen sits on: a linear gradient (night at the top,
 * the horizon band low in the frame, shadow at the bottom) plus a separate
 * radial glow high in the frame. The two layers are deliberately independent —
 * the linear sky sets the mood, the glow gives the time its halo.
 */
export function SkyBackground({
  glow = true,
  variant = 'default',
  style,
  children,
  ...rest
}: SkyBackgroundProps) {
  const theme = useSkyTheme(variant);

  return (
    <View style={[styles.root, style]} {...rest}>
      <LinearGradient
        colors={theme.sky.colors}
        locations={theme.sky.locations}
        style={StyleSheet.absoluteFill}
      />
      {glow && <HeroGlow variant={variant} />}
      {children}
    </View>
  );
}

function HeroGlow({ variant }: { variant: SkyVariant }) {
  const { glow } = useSkyTheme(variant);

  return (
    // width/height are required as props, not just style: without them the SVG
    // viewport collapses on web and the glow renders in the top-left corner.
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
      <Defs>
        <RadialGradient id="heroGlow" cx="50%" cy="28%" r="60%">
          <Stop offset="0%" stopColor={`rgb(${glow.color})`} stopOpacity={glow.inner} />
          <Stop offset="45%" stopColor={`rgb(${glow.color})`} stopOpacity={glow.mid} />
          <Stop offset="72%" stopColor={`rgb(${glow.color})`} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill="url(#heroGlow)" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
