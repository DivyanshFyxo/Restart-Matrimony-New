import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Logo } from "@/components/brand/Logo";
import { AppIcon } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { HEADER_BUTTON_SIZE, IconButton } from "@/components/ui/IconButton";
import { useAppTheme } from "@/theme/useAppTheme";

type MatchHeaderProps = {
  /** Active filters, shown as a number on the button. */
  filterCount: number;
  onFilterPress: () => void;
};

export function MatchHeader({ filterCount, onFilterPress }: MatchHeaderProps) {
  const { colors, spacing, ms } = useAppTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{ backgroundColor: colors.background, paddingTop: insets.top }}
    >
      <View
        style={{
          height: ms(64),
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: spacing.lg,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        }}
      >
        {/* As wide as the button, so the title stays centered. */}
        <View style={{ width: ms(HEADER_BUTTON_SIZE) }}>
          <Logo size={ms(32)} />
        </View>
        <AppText
          variant="h2"
          align="center"
          accessibilityRole="header"
          style={{ flex: 1, fontFamily: "Poppins_700Bold" }}
        >
          Discover
        </AppText>
        <View>
          <IconButton
            accessibilityLabel={
              filterCount > 0
                ? `Filter matches, ${filterCount} active`
                : "Filter matches"
            }
            onPress={onFilterPress}
          >
            <AppIcon name="filter" size={ms(24)} />
          </IconButton>
          {filterCount > 0 ? (
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                top: -ms(3),
                right: -ms(3),
                minWidth: ms(19),
                height: ms(19),
                paddingHorizontal: ms(4),
                alignItems: "center",
                justifyContent: "center",
                borderRadius: ms(10),
                backgroundColor: colors.accent,
              }}
            >
              <AppText
                maxFontSizeMultiplier={1}
                style={{
                  color: "#FFFFFF",
                  fontFamily: "Poppins_600SemiBold",
                  fontSize: ms(11),
                  lineHeight: ms(15),
                }}
              >
                {filterCount}
              </AppText>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}
