import Ionicons from "@expo/vector-icons/Ionicons";
import { TextInput, View } from "react-native";
import { PressableOpacity } from "@/components/ui/PressableOpacity";

import { useAppTheme } from "@/theme/useAppTheme";
import { fonts } from "@/theme/tokens";

type Props = {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
};

/** Rounded, theme-aware search field shared by the help hub and FAQ screen. */
export function HelpSearch({
  value,
  onChangeText,
  placeholder = "Search help and FAQs",
}: Props) {
  const { colors, spacing, radii, ms } = useAppTheme();

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.sm,
        minHeight: ms(48),
        paddingHorizontal: spacing.md,
        borderRadius: radii.pill,
        borderWidth: 1,
        borderColor: colors.cardBorder,
        backgroundColor: colors.surface,
      }}
    >
      <Ionicons name="search-outline" size={ms(18)} color={colors.textMuted} />

      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        returnKeyType="search"
        autoCorrect={false}
        autoCapitalize="none"
        accessibilityLabel={placeholder}
        style={{
          flex: 1,
          paddingVertical: 0,
          color: colors.text,
          fontFamily: fonts.regular,
          fontSize: ms(14),
        }}
      />

      {value.length > 0 ? (
        <PressableOpacity
          onPress={() => onChangeText("")}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          pressedOpacity={0.6}
        >
          <Ionicons
            name="close-circle"
            size={ms(18)}
            color={colors.textMuted}
          />
        </PressableOpacity>
      ) : null}
    </View>
  );
}
