import { Image } from "expo-image";
import { View } from "react-native";

import { useMyProfile } from "@/api/profile/hooks/useProfile";
import { AppText } from "@/components/ui/AppText";
import { Doodle } from "@/components/ui/Doodle";
import { IconButton } from "@/components/ui/IconButton";
import { useAppTheme } from "@/theme/useAppTheme";
import { profileImageSource } from "@/utils/image";

import { SidebarPressable } from "./SidebarPressable";

type Props = {
  onPress: () => void;
  onClose: () => void;
  topInset: number;
};

/** Colored top of the drawer: photo, name and a link to the profile. */
export function SidebarProfileCard({ onPress, onClose, topInset }: Props) {
  const { colors, spacing, radii, ms, isDark } = useAppTheme();
  const { data: profile } = useMyProfile();

  const name =
    [profile?.firstName, profile?.lastName].filter(Boolean).join(" ") ||
    profile?.fullName ||
    "Your profile";
  const photo = ms(72);

  return (
    <View
      style={{
        overflow: "hidden",
        paddingTop: topInset + spacing.sm,
        paddingHorizontal: spacing.lg,
        paddingBottom: spacing.lg + ms(34),
        backgroundColor: isDark ? "#5A2BC0" : "#6D2FE0",
      }}
    >
      <View style={{ position: "absolute", right: -ms(6), bottom: ms(28), opacity: 0.95 }}>
        <Doodle name="couple-bench" width={ms(176)} />
      </View>
      <View style={{ alignItems: "flex-end" }}>
        <IconButton icon="close" accessibilityLabel="Close menu" onPress={onClose} />
      </View>

      <SidebarPressable
        accessibilityRole="button"
        accessibilityLabel={`${name}, view profile`}
        onPress={onPress}
        style={{ gap: spacing.sm, paddingRight: ms(168) }}
        pressedStyle={{ opacity: 0.7 }}
      >
        <View>
          <Image
            source={profileImageSource(profile?.profilePhoto, profile?.gender)}
            contentFit="cover"
            style={{
              width: photo,
              height: photo,
              borderRadius: photo / 2,
              borderWidth: 3,
              borderColor: "#fff",
              backgroundColor: colors.skeleton,
            }}
          />
          {profile?.kycStatus === "verified" ? (
            <View style={{ position: "absolute", left: photo * 0.7, bottom: 0 }}>
              <Doodle name="badge" width={ms(24)} />
            </View>
          ) : null}
        </View>
        <AppText variant="h2" color="textInverse" numberOfLines={2}>
          {name}
        </AppText>
        <View
          style={{
            alignSelf: "flex-start",
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.xs,
            borderRadius: radii.pill,
            backgroundColor: "rgba(255,255,255,0.2)",
          }}
        >
          <AppText variant="label" color="textInverse">
            View profile
          </AppText>
        </View>
      </SidebarPressable>
    </View>
  );
}
