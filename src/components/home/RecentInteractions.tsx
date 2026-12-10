import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { memo, useCallback, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { EmptyState } from "@/components/ui/EmptyState";
import { PressableScale } from "@/components/ui/PressableScale";
import { SeeAllButton } from "@/components/ui/SeeAllButton";
import type { ProfileSummary } from "@/schemas/home";
import { useAppTheme } from "@/theme/useAppTheme";
import { toImageSource } from "@/utils/image";

type RecentInteractionsProps = {
  profiles: ProfileSummary[];
  onProfilePress: (profile: ProfileSummary) => void;
  onSeeAll?: () => void;
};

export type CardProfile = ProfileSummary & {
  isOnline?: boolean;
};

type IconName = keyof typeof Ionicons.glyphMap;

export type InteractionMeta = {
  label: string;
  icon: IconName;
  color: string;
};

const MAX_CARDS = 8;

const DEFAULT_INTERACTION_META: InteractionMeta = {
  label: "Activity",
  icon: "sparkles",
  color: "#8944FF",
};

export const INTERACTION_META: Record<string, InteractionMeta> = {
  LIKE: {
    label: "Liked you",
    icon: "heart",
    color: "#FD595C",
  },
  SAVE: {
    label: "Saved you",
    icon: "bookmark",
    color: "#8944FF",
  },
  VIEW: {
    label: "Viewed you",
    icon: "eye",
    color: "#0EA5E9",
  },
  INTEREST_SENT: {
    label: "Interest sent",
    icon: "paper-plane",
    color: "#F59E0B",
  },
  INTEREST_RECEIVED: {
    label: "Sent interest",
    icon: "mail",
    color: "#10B981",
  },
  INTEREST_ACCEPTED: {
    label: "Accepted",
    icon: "checkmark-circle",
    color: "#10B981",
  },
};

export function getInteractionMeta(type?: string): InteractionMeta {
  if (!type || !Object.prototype.hasOwnProperty.call(INTERACTION_META, type)) {
    return DEFAULT_INTERACTION_META;
  }
  return INTERACTION_META[type] ?? DEFAULT_INTERACTION_META;
}

function getInitials(name?: string): string {
  const letters = (name ?? "")
    .split(" ")
    .filter(Boolean)
    .map((word) => word[0] ?? "")
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return letters || "?";
}

function formatInteractionTime(value?: string): string {
  if (!value) return "Recently";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently";

  const minutes = Math.floor((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;

  const today = new Date();
  if (date.toDateString() === today.toDateString()) {
    return `${Math.floor(minutes / 60)}h ago`;
  }

  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";

  return date.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

type InteractionCardProps = {
  profile: CardProfile;
  width: number;
  onPress: (profile: ProfileSummary) => void;
};

/**
 * Minimal portrait photo card: interaction badge at top, name/age + time at bottom.
 */
export const InteractionCard = memo(function InteractionCard({
  profile,
  width,
  onPress,
}: InteractionCardProps) {
  const { colors, radii, ms, isDark } = useAppTheme();
  const [failed, setFailed] = useState(false);

  const meta = getInteractionMeta(profile.interactionType);
  const timeLabel = formatInteractionTime(profile.interactionAt);
  const firstName = profile.name?.split(" ")[0] || "Member";
  const showPhoto = Boolean(profile.photo) && !failed;
  const height = Math.round(width * 1.5);

  return (
    <PressableScale
      onPress={() => onPress(profile)}
      accessibilityRole="button"
      accessibilityLabel={`${firstName}${profile.age ? `, ${profile.age}` : ""}, ${meta.label}, ${timeLabel}`}
      style={{
        width,
        height,
        borderRadius: radii.lg,
        overflow: "hidden",
        backgroundColor: isDark ? colors.card : colors.skeleton,
        shadowColor: colors.shadow,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: isDark ? 0.28 : 0.08,
        shadowRadius: 8,
        elevation: 3,
      }}
    >
      {showPhoto ? (
        <Image
          source={toImageSource(profile.photo)}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={200}
          recyclingKey={profile.id}
          onError={() => setFailed(true)}
        />
      ) : (
        <LinearGradient
          colors={isDark ? ["#2A2036", "#1B1424"] : ["#F5F0FF", "#E9DFF8"]}
          style={StyleSheet.absoluteFill}
        >
          <View
            style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
          >
            <AppText
              style={{
                fontFamily: "Poppins_700Bold",
                fontSize: ms(30),
                color: isDark
                  ? "rgba(255,255,255,0.28)"
                  : "rgba(137,68,255,0.32)",
              }}
            >
              {getInitials(profile.name)}
            </AppText>
          </View>
        </LinearGradient>
      )}

      {/* Soft bottom gradient for text legibility */}
      <LinearGradient
        colors={["transparent", "rgba(0,0,0,0.72)"]}
        start={{ x: 0, y: 0.48 }}
        end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      {/* Top Left: Single minimal interaction badge */}
      <View
        style={{
          position: "absolute",
          top: ms(10),
          left: ms(10),
          flexDirection: "row",
          alignItems: "center",
          gap: 5,
          backgroundColor: isDark
            ? "rgba(20, 20, 26, 0.84)"
            : "rgba(255, 255, 255, 0.92)",
          borderRadius: radii.pill,
          paddingHorizontal: ms(9),
          paddingVertical: ms(4),
        }}
      >
        <Ionicons name={meta.icon} size={ms(11)} color={meta.color} />
        <AppText
          style={{
            fontFamily: "Poppins_600SemiBold",
            fontSize: ms(10),
            color: isDark ? "#F8FAFC" : "#1E293B",
          }}
        >
          {meta.label}
        </AppText>
      </View>

      {/* Bottom: Name, Age & Time only */}
      <View
        style={{
          position: "absolute",
          left: ms(12),
          right: ms(12),
          bottom: ms(10),
          gap: 1,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
          <AppText
            style={{
              flexShrink: 1,
              fontFamily: "Poppins_600SemiBold",
              fontSize: ms(16),
              color: "#FFFFFF",
            }}
            numberOfLines={1}
          >
            {firstName}
            {profile.age ? `, ${profile.age}` : ""}
          </AppText>

          {profile.isOnline ? (
            <View
              style={{
                width: ms(8),
                height: ms(8),
                borderRadius: ms(4),
                backgroundColor: "#22C55E",
                borderWidth: 1.5,
                borderColor: "#FFFFFF",
              }}
            />
          ) : null}
        </View>

        <AppText
          style={{
            fontFamily: "Poppins_400Regular",
            fontSize: ms(11),
            color: "rgba(255,255,255,0.78)",
          }}
          numberOfLines={1}
        >
          {timeLabel}
        </AppText>
      </View>
    </PressableScale>
  );
});

export function RecentInteractions({
  profiles,
  onProfilePress,
  onSeeAll,
}: RecentInteractionsProps) {
  const { colors, spacing, radii, ms, width, isTablet } = useAppTheme();

  const cardW = Math.round(
    Math.min(Math.max(width * (isTablet ? 0.28 : 0.43), ms(152)), ms(190)),
  );
  const gap = spacing.md;
  const snap = cardW + gap;

  const visible = profiles.slice(0, MAX_CARDS);

  const renderItem = useCallback(
    ({ item }: { item: ProfileSummary }) => (
      <InteractionCard profile={item} width={cardW} onPress={onProfilePress} />
    ),
    [cardW, onProfilePress],
  );

  const renderSeparator = useCallback(
    () => <View style={{ width: gap }} />,
    [gap],
  );

  const keyExtractor = useCallback((p: ProfileSummary) => p.id, []);

  return (
    <View>
      <View
        style={{
          paddingHorizontal: spacing.lg,
          marginBottom: spacing.md,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: spacing.sm,
        }}
      >
        <View style={{ flex: 1 }}>
          <AppText
            style={{
              fontFamily: "Poppins_700Bold",
              fontSize: ms(17),
              color: colors.text,
            }}
          >
            Recent Activity
          </AppText>
          <AppText
            style={{
              fontFamily: "Poppins_400Regular",
              fontSize: ms(11.5),
              color: colors.textMuted,
              marginTop: 1,
            }}
          >
            {profiles.length > 0
              ? `${profiles.length} ${profiles.length === 1 ? "person" : "people"} interacted with you`
              : "People you interacted with"}
          </AppText>
        </View>

        {profiles.length > 0 ? (
          <SeeAllButton
            count={profiles.length}
            href="/screen/home/recent-activity"
            onPress={onSeeAll}
            accessibilityLabel="See all recent activity"
          />
        ) : null}
      </View>

      {profiles.length === 0 ? (
        <View
          style={{
            marginHorizontal: spacing.lg,
            backgroundColor: colors.card,
            borderRadius: radii.xl,
            borderWidth: 1,
            borderColor: colors.cardBorder,
            padding: spacing.sm,
          }}
        >
          <EmptyState
            compact
            icon="people-outline"
            title="No recent activity yet"
            message="Likes, saves and interests will appear here."
          />
        </View>
      ) : (
        <FlatList
          data={visible}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          ItemSeparatorComponent={renderSeparator}
          horizontal
          nestedScrollEnabled
          initialNumToRender={4}
          showsHorizontalScrollIndicator={false}
          snapToInterval={snap}
          decelerationRate="fast"
          contentContainerStyle={{
            paddingHorizontal: spacing.lg,
            paddingBottom: spacing.xs,
          }}
        />
      )}
    </View>
  );
}
