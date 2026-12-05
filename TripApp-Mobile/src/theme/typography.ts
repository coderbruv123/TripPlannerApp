export const fontFamilies = {
  display: 'InstrumentSans_700Bold',
  headline: 'InstrumentSans_600SemiBold',
  title: 'InstrumentSans_600SemiBold',
  body: 'Alata_400Regular',
  bodyStrong: 'InstrumentSans_600SemiBold',
  label: 'InstrumentSans_600SemiBold',
  mono: 'monospace',
} as const;

export const typography = {
  display: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '700' as const,
    fontFamily: fontFamilies.display,
    letterSpacing: -0.25,
  },
  title: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700' as const,
    fontFamily: fontFamilies.display,
    letterSpacing: -0.25,
  },
  heading: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '600' as const,
    fontFamily: fontFamilies.headline,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400' as const,
    fontFamily: fontFamilies.body,
  },
  bodyStrong: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '600' as const,
    fontFamily: fontFamilies.bodyStrong,
  },
  label: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600' as const,
    fontFamily: fontFamilies.label,
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '400' as const,
    fontFamily: fontFamilies.body,
  },
  overline: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '700' as const,
    fontFamily: fontFamilies.label,
    letterSpacing: 0.8,
    textTransform: 'uppercase' as const,
  },
} as const;
