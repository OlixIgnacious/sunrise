/**
 * Design tokens for the "Kukuruku Sunrise" visual system.
 *
 * Source of truth: `docs/design/README.md` (generated from the Stitch mockups).
 * Keep the values here in sync with that file — screens should never hardcode
 * a color, only read one of these tokens.
 */

import { useColorScheme } from '@/hooks/use-color-scheme';

/** Accents, shared by both themes. */
export const Palette = {
  /** Reserved for the live/active alarm: the toggle, the ring, the countdown. */
  amber: '#ffa45c',
  coral: '#ff7e5f',
  /** The night side: muted, inactive, "still dark out" states. */
  indigo: '#5b4bc4',
  /** Label color on an amber fill. */
  onAmber: '#3d1c00',
} as const;

/**
 * Sunrise-quality scale. Never red/green — a bad sunrise is a forecast, not an
 * error state.
 */
export const Quality = {
  vivid: '#ff7e5f',
  good: '#ffa45c',
  fair: '#c9a227',
  flat: '#7a8699',
} as const;

/**
 * Layer 1 of the sky: one continuous vertical gradient. The warm band at 72%
 * is the horizon; the bottom falls back to near-black so foreground chrome
 * stays legible over it.
 */
const SkyDark = {
  colors: ['#12101f', '#221b3a', '#46375f', '#8a5470', '#d9705c', '#7e4050', '#331f33', '#17111f'],
  locations: [0, 0.22, 0.45, 0.62, 0.72, 0.84, 0.93, 1],
} as const;

/** Light theme sky: early morning, sun already up. */
const SkyLight = {
  colors: ['#e8e6f5', '#f3e4ec', '#ffd9c2', '#f0bda6'],
  locations: [0, 0.35, 0.72, 1],
} as const;

/** Layer 2 of the sky: the radial glow that pools behind the hero time. */
const GlowDark = { color: '255,164,92', inner: 0.45, mid: 0.14 } as const;
const GlowLight = { color: '255,150,80', inner: 0.22, mid: 0.07 } as const;

const TextDark = {
  primary: '#ffffff',
  secondary: 'rgba(255,255,255,0.68)',
  tertiary: 'rgba(255,255,255,0.45)',
} as const;

const TextLight = {
  primary: '#1b1b1d',
  secondary: 'rgba(27,27,29,0.68)',
  tertiary: 'rgba(27,27,29,0.45)',
} as const;

/**
 * Depth is glass over sky — a translucent fill and a hairline stroke, never a shadow.
 *
 * The mockups spec a white 10% fill, which works over the dark upper sky but
 * *lightens* the warm horizon band and wrecks contrast for the white text on
 * top of it. So dark-theme glass tints toward the night color instead: it still
 * reads as glass, and it doubles as the dark scrim the design system asks for
 * whenever a card lands on the glow band.
 */
const GlassDark = { fill: 'rgba(18,16,31,0.28)', stroke: 'rgba(255,255,255,0.16)' } as const;
const GlassLight = { fill: 'rgba(255,255,255,0.55)', stroke: 'rgba(255,255,255,0.75)' } as const;

/** Squircle language. */
export const Radius = {
  control: 14,
  card: 24,
  pill: 999,
} as const;

/** 8pt rhythm, with 20px side margins. */
export const Layout = {
  margin: 20,
  gapTight: 8,
  gap: 16,
  section: 24,
  sectionLoose: 32,
} as const;

export type SkyTheme = {
  scheme: 'light' | 'dark';
  sky: { colors: readonly [string, string, ...string[]]; locations: readonly [number, number, ...number[]] };
  glow: { color: string; inner: number; mid: number };
  text: { primary: string; secondary: string; tertiary: string };
  glass: { fill: string; stroke: string };
};

export function useSkyTheme(): SkyTheme {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const dark = scheme === 'dark';

  return {
    scheme,
    sky: dark ? SkyDark : SkyLight,
    glow: dark ? GlowDark : GlowLight,
    text: dark ? TextDark : TextLight,
    glass: dark ? GlassDark : GlassLight,
  };
}
