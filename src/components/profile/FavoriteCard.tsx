import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, View } from "react-native";

import type { ProfileSummary as ApiProfileSummary } from "@/api/profile/api/profile.type";
import { AppText } from "@/components/ui/AppText";
import { IconButton, type IconName } from "@/components/ui/IconButton";
import { PressableScale } from "@/components/ui/PressableScale";
import type { ProfileSummary as HomeProfileSummary } from "@/schemas/home";
import { useAppTheme } from "@/theme/useAppTheme";
import { profileImageSource } from "@/utils/image";

/** Height / width of the portrait tiles. */
export const FAVORITE_CARD_RATIO = 1.48;

type FavoriteProfile = HomeProfileSummary | ApiProfileSummary;

/** The home schema carries `photo`/`profession`/`isFavorite`; the API summary carries `profilePhoto`/`occupation`. */
function isHomeProfile(
  profile: FavoriteProfile,
): profile is HomeProfileSummary {
  return (
    "isFavorite" in profile || "photo" in profile || "profession" in profile
  );
}

type FavoriteCardProps<P extends FavoriteProfile> = {
  profile: P;
  width: number;
  onPress: (profile: P) => void;
  onToggleFavorite?: (profile: P) => void;
  actionIcon?: "heart" | "bookmark";
  active?: boolean;
};

export function FavoriteCard<P extends FavoriteProfile>({
  profile,
  width,
  onPress,
  onToggleFavorite,
  actionIcon = "heart",
  active,
}: FavoriteCardProps<P>) {
  const { colors, radii, spacing, ms } = useAppTheme();

  const height = Math.round(width * FAVORITE_CARD_RATIO);
  // Widen away from the generic so the home/API summary shapes can be split.
  const summaryProfile: FavoriteProfile = profile;
  let photo: string | number | undefined;
  let profession: string | undefined;
  let isFavorite = true;
  if (isHomeProfile(summaryProfile)) {
    photo = summaryProfile.photo;
    profession = summaryProfile.profession;
    isFavorite = summaryProfile.isFavorite;
  } else {
    photo = summaryProfile.profilePhoto;
    profession = summaryProfile.occupation;
  }
  const isActive = active ?? isFavorite;

  const gender = profile.gender?.trim().toLowerCase();
  const genderIcon: IconName | undefined =
    gender === "female" ? "female" : gender === "male" ? "male" : undefined;

  const meta = profile.zodiac ?? profile.city ?? profession;
  const isBookmark = actionIcon === "bookmark";
  const badgeSize = ms(34);

  const badgeIcon: IconName = isBookmark
    ? isActive
      ? "bookmark"
      : "bookmark-outline"
    : isActive
      ? "heart"
      : "heart-outline";

  return (
    <View style={{ width, height }}>
      <PressableScale
        onPress={() => onPress(profile)}
        accessibilityRole="button"
        accessibilityLabel={`${profile.name}${profile.age ? `, ${profile.age}` : ""}`}
        style={{ flex: 1, borderRadius: radii.xl }}
      >
        <View
          style={{
            flex: 1,
            borderRadius: radii.xl,
            overflow: "hidden",
            backgroundColor: colors.skeleton,
          }}
        >
          <Image
            source={profileImageSource(photo, profile.gender)}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={250}
            recyclingKey={profile.id}
          />

          <LinearGradient
            colors={["transparent", "rgba(0,0,0,0.22)", "rgba(0,0,0,0.86)"]}
            locations={[0.3, 0.58, 1]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />

          <View
            style={{
              position: "absolute",
              left: spacing.sm,
              right: spacing.sm,
              bottom: spacing.sm,
              gap: ms(6),
            }}
          >
            <AppText
              numberOfLines={1}
              style={{
                fontFamily: "Poppins_700Bold",
                fontSize: ms(16),
                lineHeight: ms(22),
                color: "#fff",
              }}
            >
              {profile.name}
            </AppText>

            <View
              style={{ flexDirection: "row", flexWrap: "wrap", gap: ms(5) }}
            >
              {profile.age != null ? (
                <InfoPill icon={genderIcon} label={String(profile.age)} />
              ) : null}
              {meta ? <InfoPill label={meta} /> : null}
            </View>
          </View>
        </View>
      </PressableScale>

      {/* Badge is a sibling of the card so tapping it never opens the profile. */}
      <View
        style={{ position: "absolute", top: spacing.sm, right: spacing.sm }}
      >
        {onToggleFavorite ? (
          <IconButton
            icon={badgeIcon}
            tone="glass"
            size={34}
            iconColor={colors.primary}
            accessibilityLabel={
              isBookmark
                ? isActive
                  ? "Remove from saved profiles"
                  : "Save profile"
                : isActive
                  ? "Remove from favourites"
                  : "Add to favourites"
            }
            onPress={() => onToggleFavorite(profile)}
          />
        ) : (
          <View
            style={{
              width: badgeSize,
              height: badgeSize,
              borderRadius: badgeSize / 2,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "rgba(255,255,255,0.92)",
            }}
          >
            <Ionicons
              name={badgeIcon}
              size={badgeSize * 0.5}
              color={colors.primary}
            />
          </View>
        )}
      </View>
    </View>
  );
}

function InfoPill({ icon, label }: { icon?: IconName; label: string }) {
  const { ms } = useAppTheme();

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: ms(4),
        paddingHorizontal: ms(7),
        paddingVertical: ms(2),
        borderRadius: 999,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.85)",
        backgroundColor: "rgba(0,0,0,0.16)",
        maxWidth: "100%",
      }}
    >
      {icon ? <Ionicons name={icon} size={ms(11)} color="#fff" /> : null}
      <AppText
        numberOfLines={1}
        style={{
          fontFamily: "Poppins_500Medium",
          fontSize: ms(11),
          lineHeight: ms(16),
          color: "#fff",
          flexShrink: 1,
        }}
      >
        {label}
      </AppText>
    </View>
  );
}
