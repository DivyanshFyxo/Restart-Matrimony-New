import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { AppText } from '@/components/ui/AppText';
import { useAppTheme } from '@/theme/useAppTheme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type ProgressRingProps = {
  /** 0–100 */
  value: number;
  size: number;
  strokeWidth?: number;
};

/** Circular progress that animates from 0 to `value` on mount. */
export function ProgressRing({ value, size, strokeWidth }: ProgressRingProps) {
  const { colors } = useAppTheme();
  const stroke = strokeWidth ?? Math.max(3, size * 0.09);
  // One point of room, so the round edge is never cut off.
  const radius = (size - stroke) / 2 - 1;
  const circumference = 2 * Math.PI * radius;
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(withTiming(Math.min(100, Math.max(0, value)) / 100, { duration: 1100, easing: Easing.out(Easing.cubic) }));
  }, [value, progress]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - progress.get()),
  }));

  return (
    <View
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: value }}
    >
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={colors.border} strokeWidth={stroke} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.primary}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          animatedProps={animatedProps}
          fill="none"
        />
      </Svg>
      <AppText variant="captionMedium">{`${Math.round(value)}%`}</AppText>
    </View>
  );
}
