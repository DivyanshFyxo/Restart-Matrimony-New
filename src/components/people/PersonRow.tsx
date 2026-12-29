import { Image } from "expo-image";
import type { ReactNode } from "react";
import { View } from "react-native";

import type { ProfileSummary } from "@/api/profile/api/profile.type";
import { AppIcon } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { PressableOpacity } from "@/components/ui/PressableOpacity";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAppTheme } from "@/theme/useAppTheme";
import { profileImageSource } from "@/utils/image";

import { personLines } from "./personLines";

const PHOTO_WIDTH = 84;
const PHOTO_HEIGHT = 104;

type PersonRowProps = {
  profile: ProfileSummary;
  onPress: (profile: ProfileSummary) => void;
  /** Next to the name, e.g. a remove button. */
  trailing?: ReactNode;
  /** Under the facts, e.g. a status or answer buttons. */
  children?: ReactNode;
};

/** One person: photo on the left, facts beside it. Rows are split by a line, not boxed. */
export function PersonRow({
  profile,
  onPress,
  trailing,
  children,
}: PersonRowProps) {
  const { colors, spacing, radii, ms } = useAppTheme();
  const { title, ageText, work, place } = personLines(profile);

  return (
    <View
      style={{
        flexDirection: "row",
        gap: spacing.md,
        paddingVertical: spacing.lg,
        borderBottomWidth: 1,
        borderBottomColor: colors.cardBorder,
      }}
    >
      <PressableOpacity
        onPress={() => onPress(profile)}
        accessibilityRole="imagebutton"
        accessibilityLabel={`Open ${profile.name}'s profile`}
        pressedOpacity={0.8}
      >
        <Image
          source={profileImageSource(profile.profilePhoto, profile.gender)}
          style={{
            width: ms(PHOTO_WIDTH),
            height: ms(PHOTO_HEIGHT),
            borderRadius: radii.lg,
            backgroundColor: colors.skeleton,
          }}
          contentFit="cover"
          transition={200}
          recyclingKey={profile.id}
        />
      </PressableOpacity>

      <View style={{ flex: 1, justifyContent: "center" }}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <PressableOpacity
            onPress={() => onPress(profile)}
            accessibilityRole="button"
            accessibilityLabel={[title, work, place].filter(Boolean).join(", ")}
            pressedOpacity={0.6}
            style={{ flex: 1 }}
          >
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <AppText
                variant="h3"
                numberOfLines={1}
                style={{ flexShrink: 1 }}
              >
                {profile.name}
              </AppText>
              {ageText ? <AppText variant="h3">{ageText}</AppText> : null}
              {profile.kycStatus === "verified" ? (
                <View style={{ marginLeft: ms(5) }}>
                  <AppIcon
                    name="verified"
                    size={ms(18)}
                    color="#FFFFFF"
                    accent={colors.accent}
                  />
                </View>
              ) : null}
            </View>
            {work ? (
              <AppText numberOfLines={1} style={{ marginTop: spacing.xxs }}>
                {work}
              </AppText>
            ) : null}
            {place ? (
              <AppText color="textMuted" numberOfLines={1}>
                {place}
              </AppText>
            ) : null}
          </PressableOpacity>
          {trailing}
        </View>
        {children}
      </View>
    </View>
  );
}

/** Same shape as PersonRow while the list loads. */
export function PersonRowsSkeleton({ count = 5 }: { count?: number }) {
  const { colors, spacing, radii, ms } = useAppTheme();

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading profiles"
      style={{ paddingHorizontal: spacing.lg }}
    >
      {Array.from({ length: count }, (_, index) => (
        <View
          key={index}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.md,
            paddingVertical: spacing.lg,
            borderBottomWidth: 1,
            borderBottomColor: colors.cardBorder,
          }}
        >
          <Skeleton
            width={ms(PHOTO_WIDTH)}
            height={ms(PHOTO_HEIGHT)}
            radius={radii.lg}
          />
          <View style={{ flex: 1, gap: spacing.sm }}>
            <Skeleton width="62%" height={ms(16)} radius={ms(8)} />
            <Skeleton width="44%" height={ms(12)} radius={ms(6)} />
            <Skeleton width="36%" height={ms(12)} radius={ms(6)} />
          </View>
        </View>
      ))}
    </View>
  );
}
