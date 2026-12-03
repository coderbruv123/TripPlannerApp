export type ThemeMode = 'light' | 'dark';

export type ThemeColors = {
  brand: string;
  brandStrong: string;
  brandInk: string;
  brand50: string;
  brand100: string;
  navy: string;
  ink: string;
  body: string;
  muted: string;
  faint: string;
  canvas: string;
  surface: string;
  line: string;
  lineSoft: string;
  accent: string;
  danger: string;
  sky: string;
  white: string;
  onBrand: string;
  background: string;
  primary: string;
  primaryDark: string;
  text: string;
  textMuted: string;
  border: string;
  placeholder: string;
  // New tokens from updated design
  mint: string;
  heroStart: string;
  heroEnd: string;
  cardShadow: string;
};

// New design system: Himalayan Teal + Midnight Navy + Fenn Orange
export const lightColors: ThemeColors = {
  brand: '#00685D',       // Himalayan teal
  brandStrong: '#004D44', // deeper teal for pressed states
  brandInk: '#002E28',    // very dark teal for text on brand surfaces
  brand50: '#E6F4F2',     // teal tint background
  brand100: '#B3DDD8',    // stronger teal tint

  navy: '#0C1B33',        // midnight navy (unchanged)
  ink: '#171D1B',         // near-black with teal undertone
  body: '#3D4946',        // body text
  muted: '#6B7975',       // muted text
  faint: '#9BAEAA',       // placeholder / faint

  canvas: '#F5FAF8',      // slightly teal-tinted off-white
  surface: '#FFFFFF',
  line: '#D6E4E0',        // teal-tinted border
  lineSoft: '#EBF3F0',    // soft teal-tinted divider

  accent: '#F28A3C',      // Fenn orange (replaces amber)
  danger: '#D92D20',
  sky: '#2E90FA',
  white: '#FFFFFF',
  onBrand: '#FFFFFF',
  mint: '#2DD4BF',        // scarf mint

  background: '#F5FAF8',
  primary: '#00685D',
  primaryDark: '#004D44',
  text: '#171D1B',
  textMuted: '#3D4946',
  border: '#D6E4E0',
  placeholder: '#9BAEAA',

  heroStart: '#0C1B33',   // hero gradient start
  heroEnd: '#00685D',     // hero gradient end
  cardShadow: 'rgba(0,104,93,0.10)',
};

export const darkColors: ThemeColors = {
  brand: '#2DD4BF',       // mint in dark (bright teal)
  brandStrong: '#25B8A4',
  brandInk: '#B8F2EA',
  brand50: '#0A201E',
  brand100: '#0F2F2C',

  navy: '#E4EDF0',        // inverted for text
  ink: '#DEE9E5',
  body: '#AAB9B5',
  muted: '#7A8F8B',
  faint: '#5A706C',

  canvas: '#0B1419',      // near-black dark surface
  surface: '#16232A',     // dark navy card
  line: '#243039',
  lineSoft: '#1B2A30',

  accent: '#F5A05A',      // warmer orange in dark
  danger: '#F97066',
  sky: '#53B1FD',
  white: '#FFFFFF',
  onBrand: '#0B1419',
  mint: '#2DD4BF',

  background: '#0B1419',
  primary: '#2DD4BF',
  primaryDark: '#25B8A4',
  text: '#DEE9E5',
  textMuted: '#AAB9B5',
  border: '#243039',
  placeholder: '#5A706C',

  heroStart: '#030A0E',
  heroEnd: '#0F2F2C',
  cardShadow: 'rgba(0,0,0,0.30)',
};

// Backward-compatible default export for any remaining static imports.
export const colors = lightColors;
