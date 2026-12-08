import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

import { lightImpactHaptic } from '@/utils/haptic';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

type PressableScaleProps = Omit<PressableProps, 'style' | 'children'> & {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** How far it shrinks while pressed. */
  activeScale?: number;
  haptic?: boolean;
};

const SPRING = { damping: 16, stiffness: 320, mass: 0.6 } as const;

/** Any tappable card/tile: springs down on press, optional light haptic. */
export function PressableScale({
  children,
  style,
  activeScale = 0.97,
  haptic = false,
  onPressIn,
  onPressOut,
  ...rest
}: PressableScaleProps) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <Animated.View style={[style, animatedStyle]}>
      <Pressable
        {...rest}
        style={{ flex: 1 }}
        onPressIn={(e) => {
          scale.set(withSpring(activeScale, SPRING));
          if (haptic) lightImpactHaptic();
          onPressIn?.(e);
        }}
        onPressOut={(e) => {
          scale.set(withSpring(1, SPRING));
          onPressOut?.(e);
        }}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
