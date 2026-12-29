import { useEffect, useState } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { Logo } from "@/components/brand/Logo";
import { AppText } from "@/components/ui/AppText";
import { useAuthStore } from "@/store/authStore";
import { useAppTheme } from "@/theme/useAppTheme";

/**
 * Covers the app while the session ends, so the signed-in screens are never
 * seen emptying, then fades out over the welcome screen.
 */
export function LogoutCurtain() {
  const active = useAuthStore((state) => state.isLoggingOut);
  const [mounted, setMounted] = useState(false);
  if (active && !mounted) setMounted(true);
  return mounted ? (
    <Curtain active={active} onHidden={() => setMounted(false)} />
  ) : null;
}

function Curtain({
  active,
  onHidden,
}: {
  active: boolean;
  onHidden: () => void;
}) {
  const { colors, spacing, ms } = useAppTheme();
  const reduceMotion = useReducedMotion();
  const shown = useSharedValue(0);
  const beat = useSharedValue(0);

  useEffect(() => {
    shown.set(
      withTiming(
        active ? 1 : 0,
        {
          duration: active ? 260 : 480,
          easing: active ? Easing.out(Easing.quad) : Easing.inOut(Easing.cubic),
        },
        (finished) => {
          if (finished && !active) scheduleOnRN(onHidden);
        },
      ),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onHidden is a new function each render
  }, [active, shown]);

  useEffect(() => {
    if (reduceMotion) return;
    beat.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: 180 }),
          withTiming(0, { duration: 520 }),
        ),
        -1,
      ),
    );
    return () => cancelAnimation(beat);
  }, [beat, reduceMotion]);

  const curtain = useAnimatedStyle(() => ({ opacity: shown.get() }));
  const logo = useAnimatedStyle(() => ({
    transform: [
      { scale: interpolate(shown.get(), [0, 1], [0.9, 1]) + beat.get() * 0.07 },
    ],
  }));

  return (
    <Animated.View
      accessibilityViewIsModal
      accessibilityLiveRegion="polite"
      style={[
        StyleSheet.absoluteFill,
        {
          alignItems: "center",
          justifyContent: "center",
          gap: spacing.lg,
          backgroundColor: colors.background,
        },
        curtain,
      ]}
    >
      <Animated.View style={logo}>
        <Logo size={ms(84)} />
      </Animated.View>
      <AppText variant="h3">See you soon</AppText>
    </Animated.View>
  );
}
