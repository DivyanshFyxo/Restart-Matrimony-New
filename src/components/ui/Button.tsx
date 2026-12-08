import * as Haptics from 'expo-haptics';
import { safeImpactHaptic } from '@/utils/haptic';
import { useEffect, type ReactNode } from 'react';
import { Pressable, Text, View, type PressableProps } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { palette } from '@/theme/colors';
import { useAppTheme } from '@/theme/useAppTheme';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'surface' | 'ghost' | 'danger' | 'inverse';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';
export type ButtonShape = 'pill' | 'rounded';

export type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  title: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  shape?: ButtonShape;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  /** Soft brand-coloured drop shadow. */
  elevated?: boolean;
  /** Impact haptic on press-in; false to turn off. */
  haptic?: Haptics.ImpactFeedbackStyle | false;
  className?: string;
  textClassName?: string;
};

const containerByVariant: Record<ButtonVariant, string> = {
  primary: 'bg-primary active:bg-primary-pressed',
  secondary: 'bg-accent active:bg-accent-pressed',
  outline: 'border-2 border-primary bg-transparent active:bg-primary-soft dark:active:bg-night-elevated',
  surface: 'border border-border bg-white active:bg-primary-soft dark:border-night-border dark:bg-night-elevated',
  ghost: 'bg-transparent active:bg-primary-soft dark:active:bg-night-elevated',
  danger: 'bg-danger active:opacity-90',
  inverse: 'border border-white/80 bg-transparent active:bg-white/15',
};

const textByVariant: Record<ButtonVariant, string> = {
  primary: 'text-white',
  secondary: 'text-white',
  outline: 'text-primary',
  surface: 'text-primary',
  ghost: 'text-primary',
  danger: 'text-white',
  inverse: 'text-white',
};

/** Design-point sizes; scaled with ms() so buttons track screen size. */
const SIZES: Record<ButtonSize, { height: number; paddingX: number; font: number }> = {
  xs: { height: 28, paddingX: 14, font: 11 },
  sm: { height: 36, paddingX: 16, font: 13 },
  md: { height: 48, paddingX: 20, font: 15 },
  lg: { height: 54, paddingX: 24, font: 16 },
};

const shapeClass: Record<ButtonShape, string> = {
  pill: 'rounded-full',
  rounded: 'rounded-xl',
};

const SPRING = { damping: 15, stiffness: 300, mass: 0.6 } as const;

function PulseDot({ color, delay }: { color: string; delay: number }) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withDelay(delay, withRepeat(
      withSequence(withTiming(1, { duration: 280 }), withTiming(0, { duration: 280 })),
      -1,
      false,
    ));
    return () => cancelAnimation(progress);
  }, [delay, progress]);
  const style = useAnimatedStyle(() => ({
    opacity: 0.45 + progress.value * 0.55,
    transform: [{ scale: 0.75 + progress.value * 0.35 }],
  }));
  return <Animated.View style={[{ width: 7, height: 7, borderRadius: 4, backgroundColor: color }, style]} />;
}

/** App button: spring press-scale, haptic tap, pulsing loading dots, icons. */
export function Button({
  title,
  variant = 'primary',
  size = 'lg',
  shape = 'rounded',
  loading = false,
  fullWidth = true,
  disabled,
  leftIcon,
  rightIcon,
  elevated = false,
  haptic = Haptics.ImpactFeedbackStyle.Light,
  className = '',
  textClassName = 'font-poppins-semibold',
  onPressIn,
  onPressOut,
  ...rest
}: ButtonProps) {
  const { ms } = useAppTheme();
  const dims = SIZES[size];
  const scale = useSharedValue(1);
  const isDisabled = Boolean(disabled) || loading;

  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  const handlePressIn: PressableProps['onPressIn'] = (event) => {
    scale.set(withSpring(0.96, SPRING));
    if (haptic !== false) safeImpactHaptic(haptic);
    onPressIn?.(event);
  };

  const handlePressOut: PressableProps['onPressOut'] = (event) => {
    scale.set(withSpring(1, SPRING));
    onPressOut?.(event);
  };

  const lightContent = variant === 'primary' || variant === 'secondary' || variant === 'danger' || variant === 'inverse';
  const shadow = elevated ? (variant === 'secondary' ? 'shadow-lg shadow-accent/40' : 'shadow-lg shadow-primary/40') : '';

  return (
    // Reanimated views take style only; NativeWind classes go on the Pressable.
    <Animated.View style={[fullWidth ? { width: '100%' } : { alignSelf: 'flex-start' }, animatedStyle]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{ disabled: isDisabled, busy: loading }}
        disabled={isDisabled}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={{ height: ms(dims.height), paddingHorizontal: ms(dims.paddingX) }}
        className={`flex-row items-center justify-center ${shapeClass[shape]} ${shadow} ${containerByVariant[variant]} ${isDisabled ? 'opacity-55' : ''} ${className}`}
        {...rest}
      >
        {loading ? (
          <View className="flex-row items-center gap-1.5">
            <PulseDot color={lightContent ? palette.white : palette.primary} delay={0} />
            <PulseDot color={lightContent ? palette.white : palette.primary} delay={130} />
            <PulseDot color={lightContent ? palette.white : palette.primary} delay={260} />
          </View>
        ) : (
          <View className="flex-row items-center gap-2">
            {leftIcon}
            <Text style={{ fontSize: ms(dims.font) }} className={`${textClassName} ${textByVariant[variant]}`}>
              {title}
            </Text>
            {rightIcon}
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}
