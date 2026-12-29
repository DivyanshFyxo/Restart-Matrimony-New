import { useEffect, type ReactNode } from "react";
import { useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

/** Time a step takes to slide in. Move the keyboard focus after this. */
export const STEP_SLIDE_MS = 280;

type PaneProps = {
  index: number;
  active: boolean;
  position: SharedValue<number>;
  width: number;
  gutter: number;
  children: ReactNode;
};

function Pane({ index, active, position, width, gutter, children }: PaneProps) {
  const style = useAnimatedStyle(() => {
    const offset = index - position.get();
    return {
      opacity: Math.abs(offset) < 1 ? 1 : 0,
      transform: [{ translateX: offset * width }],
    };
  });

  return (
    <Animated.View
      // Not pointerEvents="none": iOS would close the keyboard of the old step
      // before the new one can take it over. Waiting steps are off screen anyway.
      accessibilityElementsHidden={!active}
      importantForAccessibility={active ? "auto" : "no-hide-descendants"}
      style={[
        { paddingHorizontal: gutter },
        // Only the open step takes up room; the others wait at its sides.
        active ? null : { position: "absolute", top: 0, left: 0, right: 0 },
        style,
      ]}
    >
      {children}
    </Animated.View>
  );
}

type StepSliderProps = {
  index: number;
  /** Side padding of the page, so steps slide from edge to edge. */
  gutter: number;
  steps: readonly ReactNode[];
};

/**
 * Steps of a form, side by side. Every step stays mounted: the old one slides
 * out while the new one slides in, so the page is never empty in between, and
 * the keyboard can stay open.
 */
export function StepSlider({ index, gutter, steps }: StepSliderProps) {
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const position = useSharedValue(index);

  useEffect(() => {
    position.set(
      reduceMotion
        ? index
        : withTiming(index, {
            duration: STEP_SLIDE_MS,
            easing: Easing.out(Easing.cubic),
          }),
    );
  }, [index, position, reduceMotion]);

  return (
    <View style={{ marginHorizontal: -gutter }}>
      {steps.map((step, i) => (
        <Pane
          key={i}
          index={i}
          active={i === index}
          position={position}
          width={width}
          gutter={gutter}
        >
          {step}
        </Pane>
      ))}
    </View>
  );
}
