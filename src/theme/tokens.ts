
export const space = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  pill: 999,
} as const;

/** Poppins families as loaded in the app (see useFonts in app/_layout.tsx). */
export const fonts = {
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semiBold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
} as const;

export const fontSize = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
  xxxl: 30,
  display: 36,
} as const;

export const iconSize = {
  xs: 14,
  sm: 18,
  md: 24,
  lg: 32,
  xl: 48,
} as const;

export const lineHeightRatio = 1.4;

export type SpaceKey = keyof typeof space;
export type RadiusKey = keyof typeof radius;
export type FontSizeKey = keyof typeof fontSize;
export type IconSizeKey = keyof typeof iconSize;

const typeScale = {
  display: { fontSize: 32, lineHeight: 40, fontFamily: 'Poppins_700Bold' },
  title: { fontSize: 24, lineHeight: 32, fontFamily: 'Poppins_700Bold' },
  h1: { fontSize: 28, lineHeight: 36, fontFamily: 'Poppins_700Bold' },
  h2: { fontSize: 22, lineHeight: 30, fontFamily: 'Poppins_600SemiBold' },
  h3: { fontSize: 18, lineHeight: 26, fontFamily: 'Poppins_600SemiBold' },
  lead: { fontSize: 16, lineHeight: 24, fontFamily: 'Poppins_500Medium' },
  body: { fontSize: 14, lineHeight: 22, fontFamily: 'Poppins_400Regular' },
  bodyMedium: { fontSize: 14, lineHeight: 22, fontFamily: 'Poppins_500Medium' },
  label: { fontSize: 13, lineHeight: 18, fontFamily: 'Poppins_500Medium' },
  caption: { fontSize: 12, lineHeight: 18, fontFamily: 'Poppins_400Regular' },
  captionMedium: { fontSize: 12, lineHeight: 18, fontFamily: 'Poppins_500Medium' },
  overline: { fontSize: 10, lineHeight: 14, fontFamily: 'Poppins_500Medium', letterSpacing: 0.4 },
} as const;

export type TypographyVariant = keyof typeof typeScale;

export function scaledType(variant: TypographyVariant, ms: (size: number, factor?: number) => number) {
  const style = typeScale[variant] ?? typeScale.body;
  const fontSize = Math.round(ms(style.fontSize));
  const lineHeight = Math.round(ms(style.lineHeight));
  return { ...style, fontSize, lineHeight };
}