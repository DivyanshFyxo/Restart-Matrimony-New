import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { PressableOpacity } from '@/components/ui/PressableOpacity';

import { selectionHaptic } from '@/utils/haptic';

import { useAppTheme } from '@/theme/useAppTheme';

export type IconName = ComponentProps<typeof Ionicons>['name'];
/**
 * `surface`: glass button for page headers. `photo`: the same button on top of a
 * photo. `glass`: small solid white badge used on cards.
 */
type Tone = 'primary' | 'accent' | 'surface' | 'photo' | 'glass';

/** Every header button uses this size, so they all match the Home menu button. */
export const HEADER_BUTTON_SIZE = 44;

type IconButtonProps = {
  icon?: IconName;
  /** Drawn icon (AppIcon) instead of `icon`. */
  children?: ReactNode;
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
  children,
  onPress,
  accessibilityLabel,
  tone = 'surface',
  size = HEADER_BUTTON_SIZE,
  iconColor,
  shape = 'circle',
  style,
  disabled,
}: IconButtonProps) {
  const { colors, ms, radii } = useAppTheme();
  const dim = ms(size);
  const radius = shape === 'circle' ? dim / 2 : radii.md;
  const isGlass = tone === 'surface' || tone === 'photo';

  const bg: Record<Tone, string> = {
    primary: colors.primary,
    accent: colors.accent,
    surface: 'transparent',
    photo: 'transparent',
    glass: 'rgba(255,255,255,0.92)',
  };
  const fg: Record<Tone, string> = {
    primary: colors.textInverse,
    accent: colors.textInverse,
    surface: colors.text,
    photo: '#FFFFFF',
    glass: colors.primary,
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
      // Fading a parent switches the glass off on iOS, so glass only scales.
      pressedOpacity={isGlass ? 1 : 0.75}
      pressedScale={0.92}
      style={[
        {
          width: dim,
          height: dim,
          borderRadius: radius,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: bg[tone],
          opacity: disabled && !isGlass ? 0.5 : 1,
        },
        style,
      ]}
    >
      {isGlass ? <GlassSurface radius={radius} onPhoto={tone === 'photo'} /> : null}
      {children ?? (
        <Ionicons
          name={icon}
          size={dim * 0.5}
          color={iconColor ?? fg[tone]}
          style={{ opacity: disabled && isGlass ? 0.4 : 1 }}
        />
      )}
    </PressableOpacity>
  );
}
