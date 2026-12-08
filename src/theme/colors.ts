export const palette = {
  primary: '#FD595C',
  primaryPressed: '#E8474A',
  accent: '#8944FF',
  accentPressed: '#7533E6',
  white: '#FFFFFF',
  black: '#1C1C1C',
  deepPurple: '#231429',
  elevatedPurple: '#2E1D36',
  softPurple: '#F8F5FF',
  softCoral: '#FFF5F5',
  navy: '#101828',
  danger: '#E5484D',
  success: '#12B76A',
  facebook: '#1877F2',
} as const;

export type ThemeColors = {
  background: string;
  /** Screen background behind cards (lavender in light mode). */
  surface: string;
  card: string;
  cardBorder: string;
  border: string;
  text: string;
  textMuted: string;
  /** Text/icons on primary, accent or photo backgrounds. */
  textInverse: string;
  primary: string;
  primarySoft: string;
  accent: string;
  accentSoft: string;
  danger: string;
  success: string;
  /** Scrim over photos so overlaid text stays readable. */
  overlay: string;
  skeleton: string;
  shadow: string;
  tabBar: string;
  tabInactive: string;
  dotActive: string;
  dotInactive: string;
};

export const THEME = {
  light: {
    blurTint: 'light' as const,
    overlay: 'rgba(255,255,255,0.72)',
    border: 'rgba(16,24,40,0.08)',
    shadow: '#101828',
    shadowOpacity: 0.12,
    pill: 'rgba(255,77,121,0.12)',
    inactiveIcon: '#667085',
  },
  dark: {
    blurTint: 'dark' as const,
    overlay: 'rgba(24,26,34,0.78)',
    border: 'rgba(255,255,255,0.10)',
    shadow: '#000000',
    shadowOpacity: 0.45,
    pill: 'rgba(255,77,121,0.20)',
    inactiveIcon: '#98A2B3',
  },
};

export const lightColors: ThemeColors = {
  background: palette.white,
  surface: palette.softPurple,
  card: palette.white,
  cardBorder: '#F0EBF7',
  border: '#ECE6F5',
  text: palette.black,
  textMuted: '#6E6878',
  textInverse: palette.white,
  primary: palette.primary,
  primarySoft: palette.softCoral,
  accent: palette.accent,
  accentSoft: '#EFE7FF',
  danger: palette.danger,
  success: palette.success,
  overlay: 'rgba(16, 10, 20, 0.62)',
  skeleton: '#ECE7F3',
  shadow: '#2B1A3D',
  tabBar: palette.white,
  tabInactive: '#9C95A8',
  dotActive: palette.accent,
  dotInactive: '#D9CCF5',

};

export const darkColors: ThemeColors = {
  background: palette.black,
  surface: palette.black,
  card: palette.deepPurple,
  cardBorder: '#3B2A44',
  border: '#3B2A44',
  text: palette.white,
  textMuted: '#B3A9BF',
  textInverse: palette.white,
  primary: palette.primary,
  primarySoft: '#3A1E27',
  accent: palette.accent,
  accentSoft: '#2F1F4D',
  danger: palette.danger,
  success: palette.success,
  overlay: 'rgba(8, 4, 12, 0.7)',
  skeleton: palette.elevatedPurple,
  shadow: '#000000',
  tabBar: palette.deepPurple,
  tabInactive: '#8A7F96',
  dotActive: palette.white,
  dotInactive: '#4A3A55',
};
