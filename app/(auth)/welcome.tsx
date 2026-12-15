import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect } from "react";
import { ScrollView, Text, View } from "react-native";
import Animated, {
  FadeInDown,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { GridBackdrop } from "@/components/auth/GridBackdrop";
import { Logo } from "@/components/brand/Logo";
import { palette } from "@/theme/colors";

const EXAMPLES = [
  "Show me matches who value emotional maturity.",
  "How does your AI know who’s compatible with me?",
  "I'm divorced. Can I find someone who understands my journey?",
] as const;

/** Slow sun spin — gentle, not flickering. */
function Sparkle() {
  const spin = useSharedValue(0);
  useEffect(() => {
    spin.set(
      withRepeat(
        withTiming(360, { duration: 12000, easing: Easing.linear }),
        -1,
      ),
    );
  }, [spin]);
  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.get()}deg` }],
  }));
  return (
    <Animated.View style={style}>
      <Ionicons name="sunny-outline" size={20} color={palette.primary} />
    </Animated.View>
  );
}

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-surface dark:bg-night">
      <GridBackdrop />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: insets.top + 40,
          paddingBottom: insets.bottom + 16,
        }}
        contentContainerClassName="px-6"
      >
        <View className="items-center">
          <Animated.View entering={FadeInDown.duration(500).delay(100)}>
            <Logo size={76} />
          </Animated.View>

          <Animated.View entering={FadeInDown.duration(500).delay(200)}>
            <Text
              accessibilityRole="header"
              className="mt-6 text-center font-poppins-semibold text-[28px] leading-[36px] text-ink dark:text-night-text"
            >
              Welcome to{"\n"}Restart Matrimony
            </Text>
            <Text className="mt-2 text-center font-poppins text-[14px] text-ink dark:text-night-muted">
              Swipe With Purpose. Connect With Depth.
            </Text>
          </Animated.View>

          <Animated.View entering={FadeInDown.duration(500).delay(300)}>
            <View className="mt-8 items-center gap-1">
              <Sparkle />
              <Text className="font-poppins text-[17px] text-ink dark:text-night-text">
                Examples
              </Text>
            </View>
          </Animated.View>

          <View className="mt-3 w-[86%] gap-3">
            {EXAMPLES.map((text) => (
              <View
                key={text}
                className="min-h-[60px] justify-center rounded-lg bg-accent px-5 py-3 shadow-md shadow-accent/30"
              >
                <Text className="text-center font-poppins text-[13.5px] leading-5 text-white">
                  “{text}”
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View className="min-h-8 flex-1" />

        <Animated.View entering={FadeInDown.duration(500).delay(400)}>
          <View className="gap-3 rounded-2xl bg-white p-4  dark:bg-night-surface">
            <Button
              title="Log In"
              size="md"
              shape="rounded"
              elevated
              textClassName="font-poppins-semibold"
              onPress={() => router.push("/login")}
            />

            <Button
              title="Sign Up"
              size="md"
              shape="rounded"
              variant="surface"
              elevated
              textClassName="font-poppins-semibold"
              className="border-1 border-primary"
              onPress={() => router.push("/signup")}
            />
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}
