/**
 * Design tokens — Catppuccin Mocha.
 * Raw hex values live in theme/palette.ts; everything else styles from here.
 */
import { Platform } from 'react-native';

import { palette } from '@/theme/palette';

export { accentCycle, palette } from '@/theme/palette';

export const colors = {
  background: palette.base,
  backgroundDeep: palette.mantle,
  surface: palette.surface0,
  surfaceRaised: palette.surface1,
  border: palette.surface2,
  text: palette.text,
  textMuted: palette.subtext1,
  textFaint: palette.subtext0,
  accent: palette.mauve,
  danger: palette.red,
  success: palette.green,
  warning: palette.peach,
  /** Neutral node fill when a character has no primary archetype. */
  nodeNeutral: palette.overlay1,
  scrim: palette.scrim,
  backgroundTranslucent: palette.baseTranslucent,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 6,
  md: 10,
  lg: 16,
  pill: 999,
} as const;

export const type = {
  /** Serif display face for character names and headers. */
  display: Platform.select({ ios: 'Georgia', default: 'serif' }),
  /** System sans for UI. */
  ui: Platform.select({ ios: 'System', default: 'sans-serif' }),
  size: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 20,
    xl: 26,
    xxl: 32,
  },
  /** Generous line height for long-form notes. */
  notesLineHeight: 26,
} as const;
