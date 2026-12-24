import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { View } from "react-native";

import { useMyProfile } from "@/api/profile/hooks/useProfile";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/useAppTheme";
import { profileImageSource } from "@/utils/image";

import { SidebarPressable } from "./SidebarPressable";

type Props = {
  onPress: () => void;
  onClose: () => void;
  topInset: number;
};

/** Drawer header in the app's own colours: title, close button and profile link. */
export function SidebarProfileCard({ onPress, onClose, topInset }: Props) {
  const { colors, spacing, radii, ms } = useAppTheme();
  const { data: profile } = useMyProfile();

  const name =
    [profile?.firstName, profile?.lastName].filter(Boolean).join(" ") ||
    profile?.fullName ||
    "Your Profile";
  const photo = ms(52);

  return (
    <View
      style={{
        paddingTop: topInset + spacing.sm,
        paddingHorizontal: spacing.lg,
        gap: spacing.md,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <AppText variant="h3" accessibilityRole="header" style={{ flex: 1 }}>
          Menu
        </AppText>
        <SidebarPressable
          accessibilityRole="button"
          accessibilityLabel="Close menu"
          hitSlop={10}
          onPress={onClose}
          style={{
            width: ms(36),
            height: ms(36),
            borderRadius: radii.md,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.cardBorder,
          }}
          pressedStyle={{ opacity: 0.6 }}
        >
          <Ionicons name="close" size={ms(20)} color={colors.text} />
        </SidebarPressable>
      </View>

      <SidebarPressable
        accessibilityRole="button"
        accessibilityLabel={`${name}, view profile`}
        onPress={onPress}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.md,
          padding: spacing.md,
          borderRadius: radii.lg,
          backgroundColor: colors.primarySoft,
        }}
        pressedStyle={{ opacity: 0.7 }}
      >
        <View
          style={{
            width: photo,
            height: photo,
            borderRadius: photo / 2,
            borderWidth: 2,
            borderColor: colors.primary,
            overflow: "hidden",
            backgroundColor: colors.card,
          }}
        >
          <Image
            source={profileImageSource(profile?.profilePhoto, profile?.gender)}
            contentFit="cover"
            style={{ width: "100%", height: "100%" }}
          />
        </View>

        <View style={{ flex: 1 }}>
          <AppText variant="lead" numberOfLines={1}>
            {name}
          </AppText>
          <AppText variant="captionMedium" color="primary">
            View profile
          </AppText>
        </View>

        <Ionicons
          name="chevron-forward"
          size={ms(18)}
          color={colors.primary}
        />
      </SidebarPressable>
    </View>
  );
}
