import Ionicons from "@expo/vector-icons/Ionicons";
import { View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { type ThemeMode, useThemeStore } from "@/store/themeStore";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";

import { SidebarPressable } from "./SidebarPressable";

const OPTIONS: {
  mode: ThemeMode;
  label: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
}[] = [
  { mode: "light", label: "Light", icon: "sunny-outline" },
  { mode: "dark", label: "Dark", icon: "moon-outline" },
  { mode: "system", label: "System", icon: "phone-portrait-outline" },
];

/** Light / Dark / System switch. The choice is persisted by the theme store. */
export function SidebarAppearance() {
  const { colors, spacing, radii, ms } = useAppTheme();
  const themeMode = useThemeStore((state) => state.themeMode);
  const setThemeMode = useThemeStore((state) => state.setThemeMode);

  return (
    <View
      style={{
        flexDirection: "row",
        padding: ms(4),
        gap: ms(4),
        borderRadius: radii.lg,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.cardBorder,
      }}
    >
      {OPTIONS.map((option) => {
        const selected = themeMode === option.mode;
        return (
          <View key={option.mode} style={{ flex: 1 }}>
            <SidebarPressable
              accessibilityRole="radio"
              accessibilityLabel={`${option.label} theme`}
              accessibilityState={{ selected }}
              onPress={() => {
                if (selected) return;
                selectionHaptic();
                setThemeMode(option.mode);
              }}
              style={{
                alignItems: "center",
                gap: ms(4),
                paddingVertical: spacing.sm,
                borderRadius: radii.md,
                backgroundColor: selected ? colors.primary : "transparent",
              }}
              pressedStyle={{ opacity: 0.7 }}
            >
              <Ionicons
                name={option.icon}
                size={ms(18)}
                color={selected ? "#FFFFFF" : colors.textMuted}
              />
              <AppText
                variant="caption"
                style={{
                  color: selected ? "#FFFFFF" : colors.textMuted,
                  fontFamily: selected
                    ? "Poppins_600SemiBold"
                    : "Poppins_400Regular",
                }}
              >
                {option.label}
              </AppText>
            </SidebarPressable>
          </View>
        );
      })}
    </View>
  );
}
