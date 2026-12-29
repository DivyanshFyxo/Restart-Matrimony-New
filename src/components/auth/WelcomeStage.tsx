import { useEffect, useState } from "react";
import { Pressable, Text, View, useWindowDimensions } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

import { Doodle, type DoodleName } from "@/components/ui/Doodle";
import { selectionHaptic } from "@/utils/haptic";
import { Logo } from "@/components/brand/Logo";

const SPRING = { damping: 11, stiffness: 130 } as const;
/** How long the two cards stay together after a tap. */
const TOGETHER_MS = 1500;

/** Where each doodle sits, as a share of the stage, and how it drifts. */
const FLOATERS: {
  name: DoodleName;
  x: number;
  y: number;
  size: number;
  tilt: number;
}[] = [
  { name: "letter", x: 0.02, y: 0.02, size: 0.17, tilt: -8 },
  { name: "chat", x: 0.43, y: 0, size: 0.15, tilt: 5 },
  { name: "coffee", x: 0.82, y: 0.03, size: 0.17, tilt: 7 },
  { name: "flower", x: 0.03, y: 0.8, size: 0.18, tilt: -6 },
  { name: "rings", x: 0.8, y: 0.8, size: 0.18, tilt: 6 },
];

/** Direction and size of each heart in the burst. */
const BURST = [
  { angle: -160, reach: 0.34, size: 0.06 },
  { angle: -130, reach: 0.42, size: 0.08 },
  { angle: -105, reach: 0.36, size: 0.055 },
  { angle: -80, reach: 0.46, size: 0.075 },
  { angle: -55, reach: 0.38, size: 0.06 },
  { angle: -28, reach: 0.4, size: 0.08 },
  { angle: -5, reach: 0.32, size: 0.055 },
];

function Floater({
  item,
  index,
  stage,
}: {
  item: (typeof FLOATERS)[number];
  index: number;
  stage: { width: number; height: number };
}) {
  const reduceMotion = useReducedMotion();
  const drift = useSharedValue(0);
  const pop = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    drift.set(
      withDelay(
        index * 260,
        withRepeat(
          withTiming(1, {
            duration: 2200 + index * 180,
            easing: Easing.inOut(Easing.sin),
          }),
          -1,
          true,
        ),
      ),
    );
  }, [drift, index, reduceMotion]);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateY: -8 * drift.get() },
      { rotate: `${item.tilt * (drift.get() * 2 - 1) + pop.get() * 24}deg` },
      { scale: 1 + pop.get() * 0.35 },
    ],
  }));

  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          left: item.x * stage.width,
          top: item.y * stage.height,
        },
        style,
      ]}
    >
      <Pressable
        hitSlop={8}
        accessible={false}
        onPress={() => {
          selectionHaptic();
          pop.set(
            withSequence(
              withTiming(1, { duration: 130 }),
              withSpring(0, { damping: 5, stiffness: 160 }),
            ),
          );
        }}
      >
        <Doodle name={item.name} width={item.size * stage.width} />
      </Pressable>
    </Animated.View>
  );
}

function BurstHeart({
  item,
  progress,
  width,
}: {
  item: (typeof BURST)[number];
  progress: SharedValue<number>;
  width: number;
}) {
  const radians = (item.angle * Math.PI) / 180;
  const dx = Math.cos(radians) * item.reach * width;
  const dy = Math.sin(radians) * item.reach * width;
  const style = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      opacity: p === 0 || p === 1 ? 0 : Math.min(1, (1 - p) * 2.2),
      transform: [
        { translateX: dx * p },
        { translateY: dy * p },
        { scale: 0.4 + p * 0.8 },
      ],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: "absolute" }, style]}
    >
      <Doodle name="heart" width={item.size * width} />
    </Animated.View>
  );
}

/** Two portraits that come together when the heart is tapped. */
export function WelcomeStage() {
  const { width: screen } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const width = Math.min(screen - 48, 380);
  const height = width * 0.9;
  const card = width * 0.36;
  const heart = Math.max(56, width * 0.18);

  const together = useSharedValue(0);
  const burst = useSharedValue(0);
  const beat = useSharedValue(0);
  const [met, setMet] = useState(false);

  useEffect(() => {
    if (reduceMotion) return;
    beat.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: 180 }),
          withTiming(0, { duration: 260 }),
          withDelay(900, withTiming(0, { duration: 0 })),
        ),
        -1,
      ),
    );
  }, [beat, reduceMotion]);

  const meet = () => {
    setMet(true);
    together.set(
      withSequence(
        withSpring(1, SPRING),
        withDelay(TOGETHER_MS, withSpring(0, SPRING)),
      ),
    );
    if (reduceMotion) return;
    burst.set(0);
    burst.set(
      withDelay(
        160,
        withTiming(1, { duration: 1100, easing: Easing.out(Easing.quad) }),
      ),
    );
  };

  const leftStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: together.get() * width * 0.06 },
      { rotate: `${-8 + together.get() * 11}deg` },
    ],
  }));
  const rightStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: -together.get() * width * 0.06 },
      { rotate: `${8 - together.get() * 11}deg` },
    ],
  }));
  const heartStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + beat.get() * 0.12 + together.get() * 0.15 }],
  }));

  const frame = {
    position: "absolute",
    top: height * 0.24,
    padding: 6,
    borderRadius: 20,
    backgroundColor: "#fff",
    shadowColor: "#3A2340",
    shadowOpacity: 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  } as const;
  const inner = { overflow: "hidden", borderRadius: 15 } as const;

  return (
    <View style={{ alignItems: "center" }}>
      <View style={{ width, height }}>
        <Animated.View
          style={[frame, { left: width * 0.06 }, leftStyle]}
          pointerEvents="none"
        >
          <View style={inner}>
            <Doodle name="portrait-woman" width={card} />
          </View>
        </Animated.View>
        <Animated.View
          style={[frame, { right: width * 0.06 }, rightStyle]}
          pointerEvents="none"
        >
          <View style={inner}>
            <Doodle name="portrait-man" width={card} />
          </View>
        </Animated.View>

        {FLOATERS.map((item, index) => (
          <Floater
            key={item.name}
            item={item}
            index={index}
            stage={{ width, height }}
          />
        ))}

        <View
          pointerEvents="box-none"
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: height * 0.68,
            height: heart,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {BURST.map((item) => (
            <BurstHeart
              key={item.angle}
              item={item}
              progress={burst}
              width={width}
            />
          ))}
          <Animated.View style={heartStyle}>
            <Pressable
              onPress={meet}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Bring the two together"
              style={{
                width: heart,
                height: heart,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: heart / 2,
                backgroundColor: "#fff",
                shadowColor: "#FD595C",
                shadowOpacity: 0.35,
                shadowRadius: 12,
                shadowOffset: { width: 0, height: 5 },
                elevation: 8,
              }}
            >
              {/* <Doodle name="heart" width={heart * 0.6} /> */}
              <Logo size={heart * 0.6} />
            </Pressable>
          </Animated.View>
        </View>
      </View>
      <Text
        accessibilityLiveRegion="polite"
        className="mt-1 text-center font-poppins-medium text-[14px] text-ink dark:text-night-muted"
      >
        {met ? "Second chances start like this." : "Go on, tap the heart"}
      </Text>
    </View>
  );
}
