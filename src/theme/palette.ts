/**
 * Catppuccin Mocha palette — raw color values.
 * Pure module (no react-native import) so the data layer and Node-run
 * unit tests can use it. The only file allowed to contain hex literals,
 * consumed everywhere else via theme/tokens.
 */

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
  /** Modal backdrop — 60% black. */
  scrim: '#00000099',
  /** Base background at 90% opacity, for overlay bars above the canvas. */
  baseTranslucent: '#1e1e2ee6',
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
