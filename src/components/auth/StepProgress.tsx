import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { useAppTheme } from "@/theme/useAppTheme";

function Segment({ filled }: { filled: boolean }) {
  const { colors, isDark } = useAppTheme();
  const reduceMotion = useReducedMotion();
  const fill = useSharedValue(filled ? 1 : 0);

  useEffect(() => {
    fill.set(withTiming(filled ? 1 : 0, { duration: reduceMotion ? 0 : 320 }));
  }, [filled, fill, reduceMotion]);

  const style = useAnimatedStyle(() => ({ width: `${fill.get() * 100}%` }));

  return (
    <View
      style={{
        width: 40,
        height: 6,
        borderRadius: 3,
        overflow: "hidden",
        backgroundColor: isDark ? colors.border : "#E4DAF5",
      }}
    >
      <Animated.View
        style={[
          { height: 6, borderRadius: 3, backgroundColor: colors.primary },
          style,
        ]}
      />
    </View>
  );
}

/** How far along a short form is. `step` starts at 0. */
export function StepProgress({ step, count }: { step: number; count: number }) {
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Step ${step + 1} of ${count}`}
      style={{ flexDirection: "row", gap: 6 }}
    >
      {Array.from({ length: count }, (_, index) => (
        <Segment key={index} filled={index <= step} />
      ))}
    </View>
  );
}
