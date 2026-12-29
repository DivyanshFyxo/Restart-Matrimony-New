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
import { Logo } from "@/components/brand/Logo";

const FRAME = {
  padding: 5,
  borderRadius: 18,
  backgroundColor: "#FFFFFF",
  shadowColor: "#3A2340",
  shadowOpacity: 0.14,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 6 },
  elevation: 5,
} as const;

/** The couple from the welcome screen, meeting once as the login page opens. */
export function AuthArt() {
  const { ms } = useAppTheme();
  const reduceMotion = useReducedMotion();
  const meet = useSharedValue(reduceMotion ? 1 : 0);
  const card = ms(92);
  const heart = ms(46);

  useEffect(() => {
    if (!reduceMotion) {
      meet.set(withDelay(260, withSpring(1, { damping: 13, stiffness: 120 })));
    }
  }, [meet, reduceMotion]);

  const left = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(meet.get(), [0, 1], [-26, 6]) },
      { rotate: `${interpolate(meet.get(), [0, 1], [-14, -6])}deg` },
    ],
  }));
  const right = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(meet.get(), [0, 1], [26, -6]) },
      { rotate: `${interpolate(meet.get(), [0, 1], [14, 6])}deg` },
    ],
  }));
  const heartStyle = useAnimatedStyle(() => ({
    transform: [{ scale: Math.max(0, meet.get()) }],
  }));

  return (
    <View pointerEvents="none" style={{ alignItems: "center", paddingTop: 8 }}>
      <View style={{ flexDirection: "row" }}>
        <Animated.View style={[FRAME, left]}>
          <View style={{ overflow: "hidden", borderRadius: 13 }}>
            <Doodle name="portrait-woman" width={card} />
          </View>
        </Animated.View>
        <Animated.View style={[FRAME, right]}>
          <View style={{ overflow: "hidden", borderRadius: 13 }}>
            <Doodle name="portrait-man" width={card} />
          </View>
        </Animated.View>
      </View>
      <Animated.View
        style={[
          {
            width: heart,
            height: heart,
            marginTop: -heart * 0.6,
            alignItems: "center",
            justifyContent: "center",
            borderRadius: heart / 2,
            backgroundColor: "#FFFFFF",
            shadowColor: "#FD595C",
            shadowOpacity: 0.28,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: 4 },
            elevation: 6,
          },
          heartStyle,
        ]}
      >
        {/* <Doodle name="heart" width={heart * 0.58} /> */}
        <Logo size={heart * 0.58} />
      </Animated.View>
    </View>
  );
}
