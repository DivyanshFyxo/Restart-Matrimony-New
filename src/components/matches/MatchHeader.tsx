import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Logo } from "@/components/brand/Logo";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/useAppTheme";
import { lightImpactHaptic } from "@/utils/haptic";

type MatchHeaderProps = {
  count: number;
  onFilterPress?: () => void;
};

export function MatchHeader({ count, onFilterPress }: MatchHeaderProps) {
  const { colors, spacing, radii, ms } = useAppTheme();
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
        <Logo size={ms(32)} />
        <View
          style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
        >
          <AppText
            variant="h2"
            style={{ fontWeight: "800", letterSpacing: -0.5 }}
          >
            Discover
          </AppText>
          <AppText
            variant="caption"
            color="textMuted"
            style={{ fontSize: ms(10), marginTop: ms(1) }}
          >
            {count > 0 ? `${count} people nearby` : "No more people nearby"}
          </AppText>
        </View>
        {/* <Pressable
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Filter matches"
          onPress={() => {
            lightImpactHaptic();
            onFilterPress?.();
          }}
          style={({ pressed }) => ({
            width: ms(40),
            height: ms(40),
            borderRadius: radii.pill,
            backgroundColor: colors.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.65 : 1,
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.5)',
          })}
        >
          <Ionicons name="options-outline" size={ms(20)} color={colors.primary} />
        </Pressable> */}
      </View>
    </View>
  );
}
