import type { ReactNode } from 'react';
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

type OrbitRingProps = {
  cx: number;
  cy: number;
  /** Radius of the dashed circle on screen. */
  radius: number;
  /** Rendered size of the ring SVG (circle diameter + stroke padding). */
  ringSize: number;
  ring: ReactNode;
  badge: ReactNode;
  badgeSize: number;
  /** Where the badge sits on the ring, in degrees (0 = 3 o'clock, clockwise). */
  badgeAngle: number;
  haloColor: string;
  /** 1 = clockwise, -1 = counter-clockwise. */
  direction: 1 | -1;
  rotation: SharedValue<number>;
  appear: SharedValue<number>;
  badgeIn: SharedValue<number>;
  pulse: SharedValue<number>;
};

export function OrbitRing({
  cx,
  cy,
  radius,
  ringSize,
  ring,
  badge,
  badgeSize,
  badgeAngle,
  haloColor,
  direction,
  rotation,
  appear,
  badgeIn,
  pulse,
}: OrbitRingProps) {
  const box = Math.max(ringSize, (radius + badgeSize) * 2);
  const center = box / 2;

  const rad = (badgeAngle * Math.PI) / 180;
  const badgeLeft = center + radius * Math.cos(rad) - badgeSize / 2;
  const badgeTop = center + radius * Math.sin(rad) - badgeSize / 2;

  const ringStyle = useAnimatedStyle(() => ({
    opacity: appear.get(),
    transform: [
      { rotate: `${rotation.get() * direction}deg` },
      { scale: interpolate(appear.get(), [0, 1], [0.82, 1]) },
    ],
  }));

  // Counter-rotate so the badge orbits with the ring but its glyph stays upright.
  const badgeStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, badgeIn.get()),
    transform: [{ rotate: `${-rotation.get() * direction}deg` }, { scale: badgeIn.get() }],
  }));

  const haloStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pulse.get(), [0, 1], [0.5, 0]),
    transform: [{ scale: interpolate(pulse.get(), [0, 1], [1, 1.9]) }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', left: cx - center, top: cy - center, width: box, height: box }, ringStyle]}
    >
      <Animated.View
        style={{
          position: 'absolute',
          left: center - ringSize / 2,
          top: center - ringSize / 2,
          width: ringSize,
          height: ringSize,
        }}
      >
        {ring}
      </Animated.View>

      <Animated.View
        style={[{ position: 'absolute', left: badgeLeft, top: badgeTop, width: badgeSize, height: badgeSize }, badgeStyle]}
      >
        <Animated.View
          style={[
            { position: 'absolute', inset: 0, borderRadius: badgeSize / 2, backgroundColor: haloColor },
            haloStyle,
          ]}
        />
        {badge}
      </Animated.View>
    </Animated.View>
  );
}
