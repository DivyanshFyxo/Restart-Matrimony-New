import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";

import Animated, { FadeInDown, ReduceMotion } from "react-native-reanimated";

type RevealProps = {
  children: ReactNode;
  index?: number;
  style?: StyleProp<ViewStyle>;
};

const MAX_DELAY_INDEX = 8;
const STAGGER_DELAY = 65;
const ANIMATION_DURATION = 420;

export function Reveal({ children, index = 0, style }: RevealProps) {
  const delay =
    Math.max(0, Math.min(Math.floor(index), MAX_DELAY_INDEX)) * STAGGER_DELAY;

  const entering = FadeInDown.delay(delay)
    .duration(ANIMATION_DURATION)
    .springify()
    .damping(18)
    .reduceMotion(ReduceMotion.System);

  return (
    <Animated.View entering={entering} style={style}>
      {children}
    </Animated.View>
  );
}
