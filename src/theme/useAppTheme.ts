import { useMemo } from 'react';
import {
  Platform,
  StyleSheet,
  type ImageStyle,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { darkColors, lightColors, type ThemeColors } from './colors';
import { useMetrics, type Metrics, type ScaleFn } from './metrics';
import { fontSize, iconSize, lineHeightRatio, radius, space } from './tokens';
import { useThemeStore } from '@/store/themeStore';

type Scaled<T extends Record<string, number>> = { [K in keyof T]: number };

type Insets = { top: number; bottom: number; left: number; right: number };

type TypographyStyle = Pick<TextStyle, 'fontSize' | 'lineHeight' | 'fontWeight'>;

export type Typography = {
  display: TypographyStyle;
  title: TypographyStyle;
  heading: TypographyStyle;
  body: TypographyStyle;
  bodySmall: TypographyStyle;
  caption: TypographyStyle;
  button: TypographyStyle;
};

export type Shadows = {
  none: ViewStyle;
  sm: ViewStyle;
  md: ViewStyle;
  lg: ViewStyle;
};

export type AppTheme = Omit<Metrics, 'scale'> & {
  /** Raw horizontal scale factor from metrics. */
  scaleFactor: number;
  /** Moderate scale helper for sizes (alias of ms). */
  scale: ScaleFn;
  /** Width percentage helper (e.g. wp(78) = 78% of screen width). */
  wp: (percent: number) => number;
  /** Height percentage helper. */
  hp: (percent: number) => number;
  colors: ThemeColors;
  isDark: boolean;
  spacing: Scaled<typeof space>;
  radii: Scaled<typeof radius>;
  fontSizes: Scaled<typeof fontSize>;
  iconSizes: Scaled<typeof iconSize>;
  typography: Typography;
  shadows: Shadows;
  insets: Insets;
  minTouchTarget: number;
};

function scaleTokens<T extends Record<string, number>>(
  tokens: T,
  scale: (n: number) => number,
): Scaled<T> {
  const out: Record<string, number> = {};
  for (const [key, value] of Object.entries(tokens)) out[key] = scale(value);
  return out as Scaled<T>;
}

function createShadows(ms: Metrics['ms'], isDark: boolean): Shadows {
  const opacityBoost = isDark ? 0.4 : 0;

  const make = (
    elevation: number,
    offsetY: number,
    blur: number,
    opacity: number,
  ): ViewStyle =>
    Platform.select<ViewStyle>({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: ms(offsetY) },
        shadowOpacity: Math.min(opacity + opacityBoost, 0.6),
        shadowRadius: ms(blur),
      },
      default: { elevation },
    }) as ViewStyle;

  return {
    none: Platform.select<ViewStyle>({
      ios: { shadowOpacity: 0 },
      default: { elevation: 0 },
    }) as ViewStyle,
    sm: make(2, 1, 3, 0.08),
    md: make(4, 3, 8, 0.12),
    lg: make(8, 6, 16, 0.16),
  };
}

function createTypography(fs: Metrics['fs']): Typography {
  const text = (size: number, weight: TextStyle['fontWeight']): TypographyStyle => {
    const scaled = fs(size);
    return {
      fontSize: scaled,
      lineHeight: Math.round(scaled * lineHeightRatio),
      fontWeight: weight,
    };
  };

  return {
    display: text(fontSize.display, '700'),
    title: text(fontSize.xxxl, '700'),
    heading: text(fontSize.xl, '600'),
    body: text(fontSize.md, '400'),
    bodySmall: text(fontSize.sm, '400'),
    caption: text(fontSize.xs, '400'),
    button: text(fontSize.md, '600'),
  };
}

export function useAppTheme(): AppTheme {
  const isDark = useThemeStore((state) => state.themeMode === 'dark');
  const metrics = useMetrics();
  const { top, bottom, left, right } = useSafeAreaInsets();

  return useMemo(() => {
    const { ms, fs, scale: scaleFactor, ...restMetrics } = metrics;
    return {
      ...restMetrics,
      ms,
      fs,
      scaleFactor,
      scale: ms,
      wp: (percent: number) => (metrics.width * percent) / 100,
      hp: (percent: number) => (metrics.height * percent) / 100,
      colors: isDark ? darkColors : lightColors,
      isDark,
      spacing: scaleTokens(space, ms),
      radii: { ...scaleTokens(radius, ms), pill: radius.pill },
      fontSizes: scaleTokens(fontSize, fs),
      iconSizes: scaleTokens(iconSize, ms),
      typography: createTypography(fs),
      shadows: createShadows(ms, isDark),
      insets: { top, bottom, left, right },
      minTouchTarget: Platform.OS === 'ios' ? 44 : 48,
    };
  }, [isDark, metrics, top, bottom, left, right]);
}

type NamedStyles<T> = { [K in keyof T]: ViewStyle | TextStyle | ImageStyle };

export function useThemedStyles<T extends NamedStyles<T>>(
  factory: (theme: AppTheme) => T,
): T {
  const theme = useAppTheme();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => StyleSheet.create(factory(theme)), [theme]);
}