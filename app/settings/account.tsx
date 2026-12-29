import { Alert, View } from "react-native";
import { PressableOpacity } from "@/components/ui/PressableOpacity";

import { useAuthStore } from "@/store/authStore";
import {
  SettingsRow,
  SettingsScreen,
  SettingsSection,
} from "@/components/sidebar/screens";
import { AppText } from "@/components/ui/AppText";
import { useMyProfile } from "@/api/profile/hooks/useProfile";
import { useAppTheme } from "@/theme/useAppTheme";
import { comingSoon } from "@/utils/notify";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";

export default function AccountScreen() {
  const { colors, spacing, radii, ms } = useAppTheme();
  const email = useAuthStore((state) => state.user?.email);
  const logout = useAuthStore((state) => state.logout);
  const { data: profile } = useMyProfile();

  return (
    <SettingsScreen
      title="Account"
      subtitle="Who is using this device"
      menuId="account"
    >
      {/* Profile hero */}
      <View
        style={{
          alignItems: "center",
          gap: spacing.md,
          paddingVertical: spacing.lg,
          backgroundColor: colors.card,
          borderRadius: radii.xl,
          borderWidth: 1,
          borderColor: colors.cardBorder,
        }}
      >
        {/* Avatar */}
        <View
          style={{
            padding: 3,
            borderRadius: radii.pill,
            borderWidth: 2.5,
            borderColor: colors.primary,
          }}
        >
          {profile?.profilePhoto ? (
            <Image
              source={{ uri: profile.profilePhoto }}
              contentFit="cover"
              style={{
                width: ms(72),
                height: ms(72),
                borderRadius: radii.pill,
              }}
            />
          ) : (
            <View
              style={{
                width: ms(72),
                height: ms(72),
                borderRadius: radii.pill,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: colors.accentSoft,
              }}
            >
              <Ionicons
                name="person-outline"
                size={ms(36)}
                color={colors.accent}
              />
            </View>
          )}
        </View>

        <View style={{ alignItems: "center", gap: 2 }}>
          <AppText variant="h2">
            {[profile?.firstName, profile?.lastName]
              .filter(Boolean)
              .join(" ") || "Your profile"}
          </AppText>
          <AppText variant="caption" color="textMuted">
            {email ?? "Personal account"}
          </AppText>
        </View>

        <PressableOpacity
          accessibilityRole="button"
          accessibilityLabel="Edit profile"
          onPress={() => router.push("/edit-profile")}
          pressedOpacity={0.75}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.xs,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.sm,
            borderRadius: radii.pill,
            backgroundColor: colors.primarySoft,
          }}
        >
          <Ionicons
            name="pencil-outline"
            size={ms(14)}
            color={colors.primary}
          />
          <AppText variant="captionMedium" color="primary">
            Edit Profile
          </AppText>
        </PressableOpacity>
      </View>

      <SettingsSection title="Current profile">
        <SettingsRow
          icon="person-outline"
          iconBg="#8944FF"
          label="Signed in as"
          value={email ?? "Personal"}
        />
        <SettingsRow
          icon="swap-horizontal-outline"
          iconBg="#5856D6"
          label="Use another account"
          description="You will be asked to sign in again"
          onPress={() => comingSoon("Switch account")}
        />
      </SettingsSection>

      <SettingsSection title="Session">
        <SettingsRow
          icon="log-out-outline"
          label="Log out"
          description="Sign out of this device"
          danger
          onPress={() =>
            Alert.alert(
              "Log out?",
              "You will need to sign in again to continue.",
              [
                { text: "Cancel", style: "cancel" },
                {
                  text: "Log out",
                  style: "destructive",
                  onPress: () => void logout(),
                },
              ],
            )
          }
        />
      </SettingsSection>
    </SettingsScreen>
  );
}
