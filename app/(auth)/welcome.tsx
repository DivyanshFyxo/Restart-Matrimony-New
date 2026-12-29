import { router } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AuthButton } from "@/components/auth/AuthButton";
import { GridBackdrop } from "@/components/auth/GridBackdrop";
import { WelcomeStage } from "@/components/auth/WelcomeStage";
import { Logo } from "@/components/brand/Logo";

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-surface dark:bg-night">
      <GridBackdrop />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: insets.top + 20,
          paddingBottom: insets.bottom + 16,
        }}
        contentContainerClassName="px-6"
      >
        <View className="items-center">
          <Animated.View entering={FadeInDown.duration(500).delay(0)}>
            <Logo size={60} />
          </Animated.View>

          <Animated.View entering={FadeInDown.duration(500).delay(80)}>
            <Text
              accessibilityRole="header"
              className="mt-4 text-center font-poppins-semibold text-[28px] leading-[36px] text-ink dark:text-night-text"
            >
              Welcome to{"\n"}Restart Matrimony
            </Text>
            <Text className="mt-2 text-center font-poppins text-[14px] text-ink-muted dark:text-night-muted">
              Swipe With Purpose. Connect With Depth.
            </Text>
          </Animated.View>

          <Animated.View
            entering={FadeInDown.duration(500).delay(160)}
            className="mt-6"
          >
            <WelcomeStage />
          </Animated.View>
        </View>

        <View className="min-h-6 flex-1" />

        <Animated.View
          entering={FadeInDown.duration(500).delay(240)}
          style={{ gap: 12 }}
        >
          <AuthButton title="Log In" onPress={() => router.push("/login")} />
          <AuthButton
            title="Sign Up"
            tone="secondary"
            onPress={() => router.push("/signup")}
          />
        </Animated.View>
      </ScrollView>
    </View>
  );
}
