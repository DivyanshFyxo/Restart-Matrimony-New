import { View } from "react-native";

import { AppIcon, type AppIconName } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { type ThemeMode, useThemeStore } from "@/store/themeStore";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";

import { SidebarPressable } from "./SidebarPressable";

const OPTIONS: {
  mode: ThemeMode;
  label: string;
  icon: AppIconName;
}[] = [
  { mode: "light", label: "Light", icon: "sun" },
  { mode: "dark", label: "Dark", icon: "moon" },
];

/** Light / Dark switch. The choice is persisted by the theme store. */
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
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: spacing.sm,
                paddingVertical: spacing.sm,
                borderRadius: radii.lg,
                backgroundColor: selected ? "#6D2FE0" : "transparent",
              }}
              pressedStyle={{ opacity: 0.7 }}
            >
              <AppIcon
                name={option.icon}
                size={ms(22)}
                color={selected ? "#FFFFFF" : colors.textMuted}
                accent={selected ? "#FFFFFF" : undefined}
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
