import { router } from "expo-router";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppIcon } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { HEADER_BUTTON_SIZE, IconButton } from "@/components/ui/IconButton";
import { useAppTheme } from "@/theme/useAppTheme";
import { navigateBack } from "@/utils/navigation";

/** Back button and centered title, laid out like the Discover header. */
export function PeopleHeader({ title }: { title: string }) {
  const { colors, spacing, ms } = useAppTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        height: insets.top + ms(64),
        paddingTop: insets.top,
        paddingHorizontal: spacing.lg,
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: colors.background,
      }}
    >
      <IconButton
        accessibilityLabel="Go back"
        onPress={() => navigateBack(router)}
      >
        <AppIcon name="back" size={ms(24)} />
      </IconButton>
      <AppText
        variant="h2"
        align="center"
        accessibilityRole="header"
        numberOfLines={1}
        style={{ flex: 1, fontFamily: "Poppins_700Bold" }}
      >
        {title}
      </AppText>
      {/* As wide as the button, so the title stays centered. */}
      <View style={{ width: ms(HEADER_BUTTON_SIZE) }} />
    </View>
  );
}
