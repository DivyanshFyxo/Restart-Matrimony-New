import { router, type Href } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";

export type SeeAllButtonProps = {
  label?: string;
  count?: number;
  href?: Href;
  onPress?: () => void;
  accessibilityLabel?: string;
};

export function SeeAllButton({
  label = "See all",
  count,
  href,
  onPress,
  accessibilityLabel,
}: SeeAllButtonProps) {
  const [isPressed, setIsPressed] = useState(false);
  const { colors, radii, spacing, ms, isDark } = useAppTheme();

  const handlePress = () => {
    selectionHaptic();
    if (onPress) {
      onPress();
      return;
    }
    if (href) {
      router.push(href);
    }
  };

  return (
    <Pressable
      onPress={handlePress}
      onPressIn={() => setIsPressed(true)}
      onPressOut={() => setIsPressed(false)}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={
        accessibilityLabel ??
        (count !== undefined ? `${label}, ${count} items` : label)
      }
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.xxs + 2,
        paddingHorizontal: spacing.sm + 2,
        paddingVertical: spacing.xxs + 3,
        borderRadius: radii.pill,
        backgroundColor: isPressed
          ? colors.primarySoft
          : isDark
            ? "rgba(255,255,255,0.06)"
            : colors.primarySoft,
        opacity: isPressed ? 0.85 : 1,
        transform: [{ scale: isPressed ? 0.97 : 1 }],
      }}
    >
      <AppText
        style={{
          fontFamily: "Poppins_600SemiBold",
          fontSize: ms(12),
          color: colors.primary,
        }}
      >
        {label}
      </AppText>

      {count !== undefined && count > 0 ? (
        <View
          style={{
            minWidth: ms(18),
            height: ms(18),
            paddingHorizontal: 5,
            borderRadius: radii.pill,
            backgroundColor: colors.primary,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <AppText
            style={{
              fontFamily: "Poppins_600SemiBold",
              fontSize: ms(10),
              color: colors.textInverse,
            }}
          >
            {count > 99 ? "99+" : count}
          </AppText>
        </View>
      ) : null}
    </Pressable>
  );
}
