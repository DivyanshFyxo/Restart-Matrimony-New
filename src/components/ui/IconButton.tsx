import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import { PressableOpacity } from '@/components/ui/PressableOpacity';

import { selectionHaptic } from '@/utils/haptic';

import { useAppTheme } from '@/theme/useAppTheme';

export type IconName = ComponentProps<typeof Ionicons>['name'];
type Tone = 'primary' | 'accent' | 'surface' | 'glass' | 'ghost';

type IconButtonProps = {
  icon: IconName;
  onPress?: () => void;
  accessibilityLabel: string;
  tone?: Tone;
  /** Diameter in design points (scaled). */
  size?: number;
  iconColor?: string;
  shape?: 'circle' | 'rounded';
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
};

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  tone = 'surface',
  size = 36,
  iconColor,
  shape = 'circle',
  style,
  disabled,
}: IconButtonProps) {
  const { colors, ms, radii } = useAppTheme();
  const dim = ms(size);

  const bg: Record<Tone, string> = {
    primary: colors.primary,
    accent: colors.accent,
    surface: colors.card,
    glass: 'rgba(255,255,255,0.92)',
    ghost: 'transparent',
  };
  const fg: Record<Tone, string> = {
    primary: colors.textInverse,
    accent: colors.textInverse,
    surface: colors.text,
    glass: colors.primary,
    ghost: colors.text,
  };

  return (
    <PressableOpacity
      onPress={() => {
        selectionHaptic();
        onPress?.();
      }}
      disabled={disabled}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      pressedOpacity={0.75}
      pressedScale={0.94}
      style={[
        {
          width: dim,
          height: dim,
          borderRadius: shape === 'circle' ? dim / 2 : radii.md,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: bg[tone],
          borderWidth: tone === 'surface' ? 1 : 0,
          borderColor: colors.cardBorder,
          opacity: disabled ? 0.5 : 1,
        },
        style,
      ]}
    >
      <Ionicons name={icon} size={dim * 0.5} color={iconColor ?? fg[tone]} />
    </PressableOpacity>
  );
}
