import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, View } from "react-native";

import { AppIcon } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/useAppTheme";
import type { ProfileSectionId, SectionStrength } from "@/utils/profileStrength";

type StepRailProps = {
  sections: readonly SectionStrength[];
  current: ProfileSectionId;
  disabled?: boolean;
  onSelect: (section: ProfileSectionId) => void;
};

/** The profile steps at a glance. Finished ones are ticked; tap one to jump to it. */
export function StepRail({ sections, current, disabled, onSelect }: StepRailProps) {
  const { colors, ms, fs } = useAppTheme();

  return (
    <View style={{ flexDirection: "row" }}>
      {sections.map((section, index) => {
        const active = section.id === current;
        const tint = active
          ? colors.primary
          : section.complete
            ? colors.success
            : colors.textMuted;
        return (
          <Pressable
            key={section.id}
            disabled={disabled || active}
            onPress={() => onSelect(section.id)}
            accessibilityRole="button"
            accessibilityLabel={`Step ${index + 1}, ${section.title}, ${
              section.complete ? "complete" : `${section.percent}% complete`
            }`}
            accessibilityState={{ selected: active, disabled }}
            style={{ flex: 1, alignItems: "center", gap: ms(4), minHeight: 48 }}
          >
            <View
              style={{
                width: ms(36),
                height: ms(36),
                borderRadius: ms(18),
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 1.5,
                borderColor: active || section.complete ? tint : colors.border,
                backgroundColor: active ? colors.primary : colors.card,
              }}
            >
              {section.complete && !active ? (
                <Ionicons name="checkmark" size={ms(17)} color={tint} />
              ) : (
                <AppIcon
                  name={section.icon}
                  size={ms(20)}
                  color={active ? "#fff" : colors.textMuted}
                  accent={active ? "#fff" : colors.textMuted}
                />
              )}
            </View>
            <AppText
              numberOfLines={1}
              maxFontSizeMultiplier={1.1}
              style={{
                fontFamily: active ? "Poppins_600SemiBold" : "Poppins_400Regular",
                fontSize: fs(11),
                color: active ? colors.primary : colors.textMuted,
              }}
            >
              {section.shortTitle}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
