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
  mint: string;
  heroStart: string;
  heroEnd: string;
  cardShadow: string;
};

// Stitch mockup tokens (light)
export const lightColors: ThemeColors = {
  brand: '#00685D',
  brandStrong: '#008376',
  brandInk: '#002E28',
  brand50: '#E7F7F4',
  brand100: '#CFF0EA',

  navy: '#0C1B33',
  ink: '#171D1B',
  body: '#3D4946',
  muted: '#6D7A76',
  faint: '#98A3A0',

  canvas: '#F5FAF8',
  surface: '#FFFFFF',
  line: '#BCC9C5',
  lineSoft: '#D8E5E1',

  accent: '#F28A3C',
  danger: '#BA1A1A',
  sky: '#2E90FA',
  white: '#FFFFFF',
  onBrand: '#FFFFFF',

  mint: '#2DD4BF',
  heroStart: '#0C1B33',
  heroEnd: '#00685D',
  cardShadow: '#0C1B33',

  background: '#F5FAF8',
  primary: '#00685D',
  primaryDark: '#008376',
  text: '#171D1B',
  textMuted: '#6D7A76',
  border: '#BCC9C5',
  placeholder: '#6D7A76',
};

export const darkColors: ThemeColors = {
  brand: '#6CD8C7',
  brandStrong: '#2BA192',
  brandInk: '#00201B',
  brand50: '#0F2F2C',
  brand100: '#14403B',

  navy: '#EAF2F1',
  ink: '#DEE4E1',
  body: '#BCC9C5',
  muted: '#879390',
  faint: '#6E7C88',

  canvas: '#0F1413',
  surface: '#171D1B',
  line: '#3D4946',
  lineSoft: '#26302D',

  accent: '#FFB787',
  danger: '#FFB4AB',
  sky: '#84CAFF',
  white: '#FFFFFF',
  onBrand: '#003731',

  mint: '#2DD4BF',
  heroStart: '#0A0F0E',
  heroEnd: '#003731',
  cardShadow: '#000000',

  background: '#0F1413',
  primary: '#6CD8C7',
  primaryDark: '#2BA192',
  text: '#DEE4E1',
  textMuted: '#879390',
  border: '#3D4946',
  placeholder: '#879390',
};

export const colors = lightColors;
