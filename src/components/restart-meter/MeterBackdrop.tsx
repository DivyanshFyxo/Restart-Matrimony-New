import { useEffect } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";

import { useAppTheme } from "@/theme/useAppTheme";
import { useMeterColors } from "./palette";

type GlowProps = {
  id: string;
  color: string;
  size: number;
  opacity: number;
  position: { top?: number; bottom?: number; left?: number; right?: number };
  drift: { x: number; y: number };
  duration: number;
};

/** A light source that fades fully to nothing, so it never shows an edge. */
function Glow({
  id,
  color,
  size,
  opacity,
  position,
  drift,
  duration,
}: GlowProps) {
  const t = useSharedValue(0);

  useEffect(() => {
    t.set(
      withRepeat(
        withTiming(1, { duration, easing: Easing.inOut(Easing.sin) }),
        -1,
        true,
      ),
    );
  }, [duration, t]);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: (t.get() - 0.5) * drift.x },
      { translateY: (t.get() - 0.5) * drift.y },
    ],
  }));

  return (
    <Animated.View
      style={[
        { position: "absolute", width: size, height: size },
        position,
        style,
      ]}
    >
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={opacity} />
            <Stop offset="0.5" stopColor={color} stopOpacity={opacity * 0.35} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={size / 2}
          fill={`url(#${id})`}
        />
      </Svg>
    </Animated.View>
  );
}

/** Slow violet and coral light behind the meter. */
export function MeterBackdrop() {
  const C = useMeterColors();
  const { isDark } = useAppTheme();
  const { width } = useWindowDimensions();
  const strength = isDark ? 1 : 0.7;

  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { overflow: "hidden" }]}
    >
      <Glow
        id="meterGlowTop"
        color={C.orbA}
        size={width * 1.5}
        opacity={0.5 * strength}
        position={{ top: -width * 0.45, left: -width * 0.25 }}
        drift={{ x: 40, y: 30 }}
        duration={9000}
      />
      <Glow
        id="meterGlowBottom"
        color={C.orbB}
        size={width * 1.3}
        opacity={0.26 * strength}
        position={{ bottom: -width * 0.6, right: -width * 0.5 }}
        drift={{ x: -50, y: 36 }}
        duration={11000}
      />
      <Glow
        id="meterGlowSide"
        color={C.orbC}
        size={width * 1.1}
        opacity={0.22 * strength}
        position={{ top: width * 0.9, left: -width * 0.6 }}
        drift={{ x: 30, y: -40 }}
        duration={13000}
      />
    </View>
  );
}
