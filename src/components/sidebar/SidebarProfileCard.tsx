import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { useMyProfile } from "@/api/profile/hooks/useProfile";
import { useAuthStore } from "@/store/authStore";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";

import { SidebarPressable } from "./SidebarPressable";

type Props = {
  onPress: () => void;
};

/** Profile card at the top of the drawer: gradient avatar ring, name, username, edit. */
export function SidebarProfileCard({ onPress }: Props) {
  const { colors, spacing, radii, ms } = useAppTheme();
  const { data: profile } = useMyProfile();
  const email = useAuthStore((state) => state.user?.email);

  const username = email ? `@${email.split("@")[0]}` : "Your Restart profile";
  const ringSize = ms(64);
  const ringWidth = 3;
  const photoSize = ringSize - ringWidth * 2 - 4;

  return (
    <SidebarPressable
      accessibilityRole="button"
      accessibilityLabel="View your account"
      onPress={() => {
        selectionHaptic();
        onPress();
      }}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.md,
        marginHorizontal: spacing.lg,
        marginTop: spacing.sm,
        padding: spacing.md,
        borderRadius: radii.xl,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.cardBorder,
      }}
      pressedStyle={{ opacity: 0.8 }}
    >
      {/* Avatar with gradient ring */}
      <LinearGradient
        colors={["#FD595C", "#FF9500"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          width: ringSize,
          height: ringSize,
          borderRadius: ringSize / 2,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View
          style={{
            width: ringSize - ringWidth * 2,
            height: ringSize - ringWidth * 2,
            borderRadius: (ringSize - ringWidth * 2) / 2,
            backgroundColor: colors.card,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <View
            style={{
              width: photoSize,
              height: photoSize,
              borderRadius: photoSize / 2,
              overflow: "hidden",
              backgroundColor: colors.accentSoft,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {profile?.profilePhoto ? (
              <Image
                source={{ uri: profile.profilePhoto }}
                contentFit="cover"
                style={{ width: photoSize, height: photoSize }}
              />
            ) : (
              <Ionicons name="person" size={ms(26)} color={colors.accent} />
            )}
          </View>
        </View>
      </LinearGradient>

      {/* Name + username */}
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="h3" numberOfLines={1}>
          {[profile?.firstName, profile?.lastName].filter(Boolean).join(" ") ||
            "Your Profile"}
        </AppText>
        <AppText variant="caption" color="textMuted" numberOfLines={1}>
          {username}
        </AppText>
      </View>

      {/* Edit button */}
      <View
        style={{
          width: ms(36),
          height: ms(36),
          borderRadius: ms(18),
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor: colors.cardBorder,
        }}
      >
        <Ionicons name="create-outline" size={ms(18)} color={colors.primary} />
      </View>
    </SidebarPressable>
  );
}
