import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { useAppTheme } from '@/theme/useAppTheme';

type CardTone = 'default' | 'primarySoft' | 'accentSoft' | 'accent';

type CardProps = {
  children: ReactNode;
  tone?: CardTone;
  padded?: boolean;
  elevated?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Themed container: background, border, radius and soft shadow come from tokens. */
export function Card({ children, tone = 'default', padded = true, elevated = true, style }: CardProps) {
  const { colors, radii, spacing, isDark } = useAppTheme();

  const background: Record<CardTone, string> = {
    default: colors.card,
    primarySoft: colors.primarySoft,
    accentSoft: colors.accentSoft,
    accent: colors.accent,
  };

  return (
    <View
      style={[
        {
          backgroundColor: background[tone],
          borderRadius: radii.lg,
          borderWidth: tone === 'default' ? 1 : 0,
          borderColor: colors.cardBorder,
          padding: padded ? spacing.lg : 0,
        },
        elevated && !isDark
          ? {
              shadowColor: colors.shadow,
              shadowOpacity: 0.06,
              shadowRadius: 12,
              shadowOffset: { width: 0, height: 4 },
              elevation: 2,
            }
          : null,
        style,
      ]}
    >
      {children}
    </View>
  );
}
