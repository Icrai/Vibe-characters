/**
 * Design tokens — Catppuccin Mocha.
 * The only file allowed to contain hex color literals.
 */
import { Platform } from 'react-native';

export const palette = {
  rosewater: '#f5e0dc',
  flamingo: '#f2cdcd',
  pink: '#f5c2e7',
  mauve: '#cba6f7',
  red: '#f38ba8',
  maroon: '#eba0ac',
  peach: '#fab387',
  yellow: '#f9e2af',
  green: '#a6e3a1',
  teal: '#94e2d5',
  sky: '#89dceb',
  sapphire: '#74c7ec',
  blue: '#89b4fa',
  lavender: '#b4befe',
  text: '#cdd6f4',
  subtext1: '#bac2de',
  subtext0: '#a6adc8',
  overlay2: '#9399b2',
  overlay1: '#7f849c',
  overlay0: '#6c7086',
  surface2: '#585b70',
  surface1: '#45475a',
  surface0: '#313244',
  base: '#1e1e2e',
  mantle: '#181825',
  crust: '#11111b',
} as const;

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
} as const;

/** Accents cycled through for archetype and relationship colors. */
export const accentCycle = [
  palette.mauve,
  palette.blue,
  palette.peach,
  palette.green,
  palette.red,
  palette.teal,
  palette.yellow,
  palette.pink,
  palette.sapphire,
  palette.maroon,
  palette.sky,
  palette.lavender,
] as const;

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
