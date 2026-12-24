import Ionicons from "@expo/vector-icons/Ionicons";
import { View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { PressableOpacity } from "@/components/ui/PressableOpacity";
import { useAppTheme } from "@/theme/useAppTheme";
import { sectionHint, type SectionStrength } from "@/utils/profileStrength";

type StrengthSectionRowProps = {
  section: SectionStrength;
  onPress: () => void;
};

/** A profile section with its progress and what is still missing. */
export function StrengthSectionRow({ section, onPress }: StrengthSectionRowProps) {
  const { colors, spacing, radii, ms } = useAppTheme();
  const { title, icon, percent, complete } = section;
  const hint = sectionHint(section);
  const tint = complete ? colors.success : colors.primary;

  return (
    <PressableOpacity
      onPress={onPress}
      pressedOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${percent}% complete. ${hint}`}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.md,
        paddingVertical: spacing.md,
      }}
    >
      <View
        style={{
          width: ms(42),
          height: ms(42),
          borderRadius: radii.md,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: tint + "16",
        }}
      >
        <Ionicons
          name={complete ? "checkmark" : icon}
          size={ms(20)}
          color={tint}
        />
      </View>

      <View style={{ flex: 1, gap: spacing.xxs }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
          <AppText variant="bodyMedium" numberOfLines={1} style={{ flex: 1 }}>
            {title}
          </AppText>
          {complete ? null : (
            <AppText variant="captionMedium" color="textMuted">
              {percent}%
            </AppText>
          )}
        </View>
        <AppText
          variant="caption"
          color={complete ? "success" : "textMuted"}
          numberOfLines={1}
        >
          {hint}
        </AppText>
        {complete ? null : (
          <View
            style={{
              height: ms(4),
              marginTop: spacing.xs,
              borderRadius: radii.pill,
              overflow: "hidden",
              backgroundColor: colors.border,
            }}
          >
            <View
              style={{
                width: `${percent}%`,
                height: "100%",
                borderRadius: radii.pill,
                backgroundColor: tint,
              }}
            />
          </View>
        )}
      </View>

      <Ionicons name="chevron-forward" size={ms(18)} color={colors.textMuted} />
    </PressableOpacity>
  );
}
