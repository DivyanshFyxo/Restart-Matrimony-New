import { useEffect, type FC } from "react";
import { StyleSheet, View, type ViewStyle } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import type { SvgProps } from "react-native-svg";

import ArmSvg from "@assets/doodles/maintenance/arm.svg";
import BackSvg from "@assets/doodles/maintenance/back.svg";
import BodySvg from "@assets/doodles/maintenance/body.svg";
import EyesSvg from "@assets/doodles/maintenance/eyes.svg";
import FrontSvg from "@assets/doodles/maintenance/front.svg";
import GearLeftSvg from "@assets/doodles/maintenance/gear-left.svg";
import GearRightSvg from "@assets/doodles/maintenance/gear-right.svg";
import GearTopSvg from "@assets/doodles/maintenance/gear-top.svg";
import LoveSvg from "@assets/doodles/maintenance/love.svg";
import SparksSvg from "@assets/doodles/maintenance/sparks.svg";

/** Every part is drawn on the same 240 x 180 canvas; positions below are on it. */
const CANVAS_WIDTH = 240;

/** `speed` follows the number of teeth (12, 8, 10), so they stay in mesh. */
const GEARS = [
  { Art: GearLeftSvg, x: 72, y: 74, speed: 1 },
  { Art: GearTopSvg, x: 121.1, y: 39.6, speed: -12 / 8 },
  { Art: GearRightSvg, x: 170.1, y: 62.4, speed: 12 / 10 },
];
const TURN_MS = 12_000;

const FEET = { x: 122, y: 156 };
const EYES = { x: 122, y: 101 };
const SHOULDER = { x: 158, y: 108 };
const LOVE = { x: 221, y: 94 };

const IN_OUT = Easing.inOut(Easing.quad);

type Size = { width: number; height: number };
type Point = { x: number; y: number };

/** Makes a part turn or grow around a point on the canvas. */
const pivot = ({ x, y }: Point, scale: number): ViewStyle => ({
  transformOrigin: [x * scale, y * scale, 0],
});

function Gear({
  Art,
  speed,
  turn,
  size,
  origin,
}: {
  Art: FC<SvgProps>;
  speed: number;
  turn: SharedValue<number>;
  size: Size;
  origin: ViewStyle;
}) {
  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: `${turn.get() * 360 * speed}deg` }],
  }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, origin, style]}>
      <Art {...size} />
    </Animated.View>
  );
}

/** A heart in a hard hat keeps the gears turning. */
export function MaintenanceArt({ width, height }: Size) {
  const still = useReducedMotion();
  const scale = width / CANVAS_WIDTH;
  const size = { width, height };

  const turn = useSharedValue(0);
  const breathe = useSharedValue(0);
  const pull = useSharedValue(0);
  const blink = useSharedValue(1);
  const rise = useSharedValue(0);

  useEffect(() => {
    if (still) return;
    turn.set(withRepeat(withTiming(1, { duration: TURN_MS, easing: Easing.linear }), -1));
    breathe.set(withRepeat(withTiming(1, { duration: 1100, easing: IN_OUT }), -1, true));
    // A firm pull, a short hold, then back for the next one.
    pull.set(
      withRepeat(
        withSequence(
          withTiming(-0.15, { duration: 260, easing: IN_OUT }),
          withTiming(1, { duration: 320, easing: Easing.out(Easing.back(1.8)) }),
          withDelay(260, withTiming(0, { duration: 620, easing: IN_OUT })),
          withDelay(340, withTiming(0, { duration: 1 })),
        ),
        -1,
      ),
    );
    blink.set(
      withRepeat(
        withSequence(
          withDelay(2400, withTiming(0.1, { duration: 80 })),
          withTiming(1, { duration: 110 }),
          withDelay(140, withTiming(0.1, { duration: 80 })),
          withTiming(1, { duration: 110 }),
        ),
        -1,
      ),
    );
    rise.set(withRepeat(withTiming(1, { duration: 3200, easing: Easing.linear }), -1));
    return () => [turn, breathe, pull, blink, rise].forEach(cancelAnimation);
  }, [still, turn, breathe, pull, blink, rise]);

  const bodyStyle = useAnimatedStyle(() => ({
    transform: [
      { scaleX: interpolate(breathe.get(), [0, 1], [1.012, 0.994]) },
      { scaleY: interpolate(breathe.get(), [0, 1], [0.985, 1.02]) },
    ],
  }));
  const armStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${pull.get() * -14}deg` }],
  }));
  const eyesStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: blink.get() }],
  }));
  // They flash at the end of each pull.
  const sparksStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pull.get(), [0.6, 1], [0, 1], "clamp"),
  }));
  const loveStyle = useAnimatedStyle(() => ({
    opacity: interpolate(rise.get(), [0, 0.2, 0.65, 1], [0, 1, 0.9, 0]),
    transform: [
      { translateY: -rise.get() * 48 * scale },
      { translateX: Math.sin(rise.get() * Math.PI * 3) * 4 * scale },
      { scale: interpolate(rise.get(), [0, 0.3, 1], [0.4, 1, 1.15]) },
    ],
  }));

  return (
    <View style={size}>
      <BackSvg {...size} />
      {GEARS.map(({ Art, speed, x, y }) => (
        <Gear
          key={x}
          Art={Art}
          speed={speed}
          turn={turn}
          size={size}
          origin={pivot({ x, y }, scale)}
        />
      ))}
      <View style={StyleSheet.absoluteFill}>
        <FrontSvg {...size} />
      </View>
      <Animated.View style={[StyleSheet.absoluteFill, pivot(LOVE, scale), loveStyle]}>
        <LoveSvg {...size} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, sparksStyle]}>
        <SparksSvg {...size} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, pivot(FEET, scale), bodyStyle]}>
        <BodySvg {...size} />
        <Animated.View style={[StyleSheet.absoluteFill, pivot(EYES, scale), eyesStyle]}>
          <EyesSvg {...size} />
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, pivot(SHOULDER, scale), armStyle]}>
          <ArmSvg {...size} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}
