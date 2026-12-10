export const palette = {
  primary: '#FD595C',
  primaryPressed: '#E8474A',
  accent: '#8944FF',
  accentPressed: '#7533E6',
  white: '#FFFFFF',
  black: '#0A0A0A',
  deepPurple: '#1A1020',
  elevatedPurple: '#24182E',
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
    overlay: 'rgba(255,255,255,0.85)',
    border: 'rgba(26,26,26,0.08)',
    shadow: '#E0E0E0',
    shadowOpacity: 0.12,
    pill: 'rgba(253,89,92,0.12)',
    inactiveIcon: '#B0B0B0',
  },
  dark: {
    blurTint: 'dark' as const,
    overlay: 'rgba(10,10,10,0.85)',
    border: 'rgba(255,255,255,0.10)',
    shadow: '#000000',
    shadowOpacity: 0.45,
    pill: 'rgba(253,89,92,0.20)',
    inactiveIcon: '#6A6A6A',
  },
};

export const lightColors: ThemeColors = {
  background: '#FFFFFF',
  surface: '#FAFAFA',
  card: '#FFFFFF',
  cardBorder: '#F0F0F0',
  border: '#E8E8E8',
  text: '#1A1A1A',
  textMuted: '#8A8A8A',
  textInverse: '#FFFFFF',
  primary: palette.primary,
  primarySoft: '#FFF5F5',
  accent: palette.accent,
  accentSoft: '#F3F0FF',
  danger: palette.danger,
  success: palette.success,
  overlay: 'rgba(26, 26, 26, 0.6)',
  skeleton: '#F0F0F0',
  shadow: '#E0E0E0',
  tabBar: '#FFFFFF',
  tabInactive: '#B0B0B0',
  dotActive: palette.accent,
  dotInactive: '#E0E0E0',
};

export const darkColors: ThemeColors = {
  background: '#0A0A0A',
  surface: '#121212',
  card: '#1A1A1A',
  cardBorder: '#2A2A2A',
  border: '#2A2A2A',
  text: '#FFFFFF',
  textMuted: '#A0A0A0',
  textInverse: '#0A0A0A',
  primary: palette.primary,
  primarySoft: '#3D1E1F',
  accent: palette.accent,
  accentSoft: '#2A1E4D',
  danger: palette.danger,
  success: palette.success,
  overlay: 'rgba(0, 0, 0, 0.8)',
  skeleton: '#2A2A2A',
  shadow: '#000000',
  tabBar: '#121212',
  tabInactive: '#6A6A6A',
  dotActive: palette.white,
  dotInactive: '#3A3A3A',
};
