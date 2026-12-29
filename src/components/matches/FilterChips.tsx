import { Pressable, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import type { ChoiceOption } from "@/schemas/editProfile";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";

type FilterChipsProps = {
  label: string;
  options: ChoiceOption[];
  selected: string[];
  onChange: (selected: string[]) => void;
  /** Without it, choosing one replaces the other. */
  multiple?: boolean;
};

/** Choices that switch off again with a second tap. Nothing chosen means "any". */
export function FilterChips({
  label,
  options,
  selected,
  onChange,
  multiple = false,
}: FilterChipsProps) {
  const { colors, spacing, radii } = useAppTheme();
  if (options.length === 0) return null;

  return (
    <View style={{ gap: spacing.sm }}>
      <AppText variant="label">{label}</AppText>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
        {options.map((option) => {
          const active = selected.includes(option.value);
          return (
            <Pressable
              key={option.value}
              accessibilityRole="checkbox"
              accessibilityLabel={`${label}: ${option.label}`}
              accessibilityState={{ checked: active }}
              onPress={() => {
                selectionHaptic();
                onChange(
                  active
                    ? selected.filter((value) => value !== option.value)
                    : multiple
                      ? [...selected, option.value]
                      : [option.value],
                );
              }}
              style={{
                minHeight: 44,
                justifyContent: "center",
                paddingHorizontal: spacing.lg,
                borderRadius: radii.pill,
                borderWidth: 1.5,
                borderColor: active ? colors.primary : colors.border,
                backgroundColor: active ? colors.primarySoft : colors.card,
              }}
            >
              <AppText
                variant="bodyMedium"
                color={active ? "primary" : "text"}
                maxFontSizeMultiplier={1.3}
              >
                {option.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
