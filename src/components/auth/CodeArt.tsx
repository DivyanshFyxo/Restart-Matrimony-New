import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
} from "react-native-reanimated";

import { Doodle } from "@/components/ui/Doodle";
import { useAppTheme } from "@/theme/useAppTheme";

/** A letter arriving with a message, shown while the code is on its way. */
export function CodeArt() {
  const { colors, isDark, ms } = useAppTheme();
  const reduceMotion = useReducedMotion();
  const letter = useSharedValue(reduceMotion ? 1 : 0);
  const chat = useSharedValue(reduceMotion ? 1 : 0);
  const size = ms(124);

  useEffect(() => {
    if (reduceMotion) return;
    letter.set(withDelay(220, withSpring(1, { damping: 12, stiffness: 120 })));
    chat.set(withDelay(520, withSpring(1, { damping: 10, stiffness: 170 })));
  }, [letter, chat, reduceMotion]);

  const letterStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(letter.get(), [0, 1], [22, 0]) },
      { rotate: `${interpolate(letter.get(), [0, 1], [-16, -5])}deg` },
    ],
  }));
  const chatStyle = useAnimatedStyle(() => ({
    transform: [{ scale: Math.max(0, chat.get()) }],
  }));

  return (
    <View pointerEvents="none" style={{ alignItems: "center" }}>
      <View
        style={{
          width: size,
          height: size,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: size / 2,
          backgroundColor: isDark ? colors.card : "#ECE3FD",
        }}
      >
        <Animated.View style={letterStyle}>
          <Doodle name="letter" width={size * 0.66} />
        </Animated.View>
        <Animated.View
          style={[
            { position: "absolute", top: -size * 0.02, right: -size * 0.14 },
            chatStyle,
          ]}
        >
          <Doodle name="chat" width={size * 0.42} />
        </Animated.View>
      </View>
    </View>
  );
}
