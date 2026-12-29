import Ionicons from "@expo/vector-icons/Ionicons";
import { View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Doodle } from "@/components/ui/Doodle";
import { PressableOpacity } from "@/components/ui/PressableOpacity";
import { useAppTheme } from "@/theme/useAppTheme";

type ShareAppCardProps = { onShare: () => void; onWhatsApp: () => void };

/** Invite a friend: straight to WhatsApp, or through the share sheet. */
export function ShareAppCard({ onShare, onWhatsApp }: ShareAppCardProps) {
  const { colors, spacing, radii, ms, isDark } = useAppTheme();
  const button = {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    minHeight: ms(46),
    paddingHorizontal: spacing.sm,
    borderRadius: radii.pill,
  } as const;

  return (
    <View
      style={{
        gap: spacing.lg,
        padding: spacing.lg,
        borderRadius: radii.xl,
        backgroundColor: isDark ? colors.accentSoft : "#EDE4FF",
      }}
    >
      <View
        style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}
      >
        <View style={{ flex: 1, gap: spacing.xs }}>
          <AppText variant="h2" accessibilityRole="header">
            Know someone starting over?
          </AppText>
          <AppText style={{ color: isDark ? colors.textMuted : "#5B4A78" }}>
            One message from you could be their first step.
          </AppText>
        </View>
        <Doodle name="invite" width={ms(124)} />
      </View>
      <View style={{ flexDirection: "row", gap: spacing.sm }}>
        <PressableOpacity
          onPress={onWhatsApp}
          accessibilityRole="button"
          accessibilityLabel="Invite on WhatsApp"
          style={[button, { backgroundColor: isDark ? "#7533E6" : "#6D2FE0" }]}
        >
          <Ionicons name="logo-whatsapp" size={ms(19)} color="#fff" />
          <AppText variant="bodyMedium" color="textInverse" numberOfLines={1}>
            WhatsApp
          </AppText>
        </PressableOpacity>
        <PressableOpacity
          onPress={onShare}
          accessibilityRole="button"
          accessibilityLabel="More ways to invite"
          style={[button, { backgroundColor: colors.card }]}
        >
          <AppText variant="bodyMedium" numberOfLines={1}>
            More ways
          </AppText>
        </PressableOpacity>
      </View>
    </View>
  );
}
