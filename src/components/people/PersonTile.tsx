import { Image } from "expo-image";
import { View } from "react-native";

import type { ProfileSummary } from "@/api/profile/api/profile.type";
import { AppText } from "@/components/ui/AppText";
import { PressableScale } from "@/components/ui/PressableScale";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAppTheme } from "@/theme/useAppTheme";
import { profileImageSource } from "@/utils/image";

import { personLines } from "./personLines";

/** Height / width of the photo. */
const PHOTO_RATIO = 1.22;

/** A clean photo with the name under it, so nothing covers the face. */
export function PersonTile({
  profile,
  width,
  onPress,
}: {
  profile: ProfileSummary;
  width: number;
  onPress: (profile: ProfileSummary) => void;
}) {
  const { colors, spacing, radii } = useAppTheme();
  const { title, ageText, work, place } = personLines(profile);
  const detail = place ?? work;

  return (
    <PressableScale
      onPress={() => onPress(profile)}
      accessibilityRole="button"
      accessibilityLabel={[title, work, place].filter(Boolean).join(", ")}
      style={{ width }}
    >
      <Image
        source={profileImageSource(profile.profilePhoto, profile.gender)}
        style={{
          width,
          height: Math.round(width * PHOTO_RATIO),
          borderRadius: radii.xl,
          backgroundColor: colors.skeleton,
        }}
        contentFit="cover"
        transition={200}
        recyclingKey={profile.id}
      />
      <View style={{ paddingTop: spacing.sm, paddingHorizontal: spacing.xs }}>
        <View style={{ flexDirection: "row" }}>
          <AppText
            variant="bodyMedium"
            numberOfLines={1}
            style={{ flexShrink: 1 }}
          >
            {profile.name}
          </AppText>
          {ageText ? <AppText variant="bodyMedium">{ageText}</AppText> : null}
        </View>
        {detail ? (
          <AppText variant="caption" color="textMuted" numberOfLines={1}>
            {detail}
          </AppText>
        ) : null}
      </View>
    </PressableScale>
  );
}

/** Same shape as a grid of PersonTile while it loads. */
export function PersonTilesSkeleton({
  width,
  gap,
}: {
  width: number;
  gap: number;
}) {
  const { spacing, radii, ms } = useAppTheme();

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading profiles"
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        columnGap: gap,
        rowGap: spacing.xl,
        padding: spacing.lg,
      }}
    >
      {Array.from({ length: 6 }, (_, index) => (
        <View key={index} style={{ width, gap: spacing.sm }}>
          <Skeleton
            width={width}
            height={Math.round(width * PHOTO_RATIO)}
            radius={radii.xl}
          />
          <Skeleton width="70%" height={ms(13)} radius={ms(7)} />
        </View>
      ))}
    </View>
  );
}
