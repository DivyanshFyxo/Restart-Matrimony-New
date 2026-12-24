import { Pressable, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { FieldLabel, FieldMessage } from "@/components/ui/FieldMessage";
import type { ChoiceOption } from "@/schemas/editProfile";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";

type ChipSelectProps = {
  label: string;
  value: string;
  options: ChoiceOption[];
  onChange: (value: string) => void;
  required?: boolean;
  error?: string;
};

/** "NEVER_MARRIED", "Never Married" and "Never married" are the same answer. */
const normalize = (value: string) =>
  value.trim().toLowerCase().replace(/[_\s]+/g, " ");

/** One-tap choice for short lists, so no sheet has to open. */
export function ChipSelect({
  label,
  value,
  options,
  onChange,
  required,
  error,
}: ChipSelectProps) {
  const { colors, spacing, radii } = useAppTheme();
  const current = normalize(value);

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label}>
      <FieldLabel label={label} required={required} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
        {options.map((option) => {
          const active =
            current !== "" &&
            (normalize(option.value) === current ||
              normalize(option.label) === current);
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ checked: active }}
              onPress={() => {
                if (active) return;
                selectionHaptic();
                onChange(option.value);
              }}
              style={{
                minHeight: 44,
                justifyContent: "center",
                paddingHorizontal: spacing.lg,
                borderRadius: radii.pill,
                borderWidth: 1.5,
                borderColor: active
                  ? colors.primary
                  : error
                    ? colors.danger
                    : colors.border,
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
      <FieldMessage error={error} />
    </View>
  );
}
