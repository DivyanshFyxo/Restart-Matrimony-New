import { Text, type TextProps } from 'react-native';

import type { ThemeColors } from '@/theme/colors';
import { scaledType, type TypographyVariant } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

type ColorToken = keyof Pick<
  ThemeColors,
  'text' | 'textMuted' | 'textInverse' | 'primary' | 'accent' | 'danger' | 'success'
>;

export type AppTextProps = TextProps & {
  variant?: TypographyVariant;
  color?: ColorToken;
  align?: 'left' | 'center' | 'right';
};

/** Theme-aware text: responsive type ramp + semantic colour token, no hard-coded sizes or hex. */
export function AppText({ variant = 'body', color = 'text', align, style, ...rest }: AppTextProps) {
  const { colors, ms } = useAppTheme();
  return (
    <Text
      {...rest}
      style={[scaledType(variant, ms), { color: colors[color] }, align ? { textAlign: align } : null, style]}
    />
  );
}
