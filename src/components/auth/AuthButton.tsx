import { ActivityIndicator, Pressable, Text } from "react-native";
import Animated, {
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { AppIcon } from "@/components/ui/AppIcon";
import { palette } from "@/theme/colors";
import { useAppTheme } from "@/theme/useAppTheme";
import { lightImpactHaptic } from "@/utils/haptic";

type AuthButtonProps = {
  title: string;
  onPress: () => void;
  /** `primary` moves the user forward, `secondary` is the other way in. */
  tone?: "primary" | "secondary";
  /** Keeps the title and swaps the arrow for a spinner. */
  loading?: boolean;
  disabled?: boolean;
};

const PRESS = { damping: 18, stiffness: 320, mass: 0.6 } as const;

/** The large pill button of the welcome, login and signup screens. */
export function AuthButton({
  title,
  onPress,
  tone = "primary",
  loading = false,
  disabled = false,
}: AuthButtonProps) {
  const { colors, isDark, ms } = useAppTheme();
  const pressed = useSharedValue(0);
  const isPrimary = tone === "primary";
  const inactive = disabled || loading;
  const height = ms(56);
  const chip = ms(40);

  const idle = isPrimary ? palette.primary : colors.card;
  const active = isPrimary ? palette.primaryPressed : colors.primarySoft;

  const buttonStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(pressed.get(), [0, 1], [idle, active]),
    transform: [{ scale: interpolate(pressed.get(), [0, 1], [1, 0.975]) }],
  }));
  const arrowStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(pressed.get(), [0, 1], [0, 4]) }],
  }));

  return (
    <Animated.View
      style={[
        {
          height,
          borderRadius: height / 2,
          opacity: disabled && !loading ? 0.5 : 1,
        },
        isPrimary
          ? !isDark && !disabled && {
              shadowColor: palette.primary,
              shadowOpacity: 0.24,
              shadowRadius: 14,
              shadowOffset: { width: 0, height: 7 },
            }
          : { borderWidth: 1.5, borderColor: isDark ? colors.border : "#E4DAF5" },
        buttonStyle,
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{ disabled: inactive, busy: loading }}
        disabled={inactive}
        onPress={onPress}
        onPressIn={() => {
          pressed.set(withSpring(1, PRESS));
          lightImpactHaptic();
        }}
        onPressOut={() => pressed.set(withSpring(0, PRESS))}
        style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
      >
        <Text
          maxFontSizeMultiplier={1.3}
          style={{
            fontFamily: "Poppins_600SemiBold",
            fontSize: ms(16),
            color: isPrimary ? palette.white : colors.text,
          }}
        >
          {title}
        </Text>
        {isPrimary ? (
          <Animated.View
            style={[
              {
                position: "absolute",
                right: (height - chip) / 2,
                width: chip,
                height: chip,
                borderRadius: chip / 2,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: palette.white,
              },
              arrowStyle,
            ]}
          >
            {loading ? (
              <ActivityIndicator size="small" color={palette.primary} />
            ) : (
              <AppIcon
                name="arrow"
                size={ms(22)}
                color={palette.primary}
              />
            )}
          </Animated.View>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}
