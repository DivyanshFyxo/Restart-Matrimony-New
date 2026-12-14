import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { memo, useCallback } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { ProfileSummary } from "@/api/profile/api/profile.type";
import { useSentLikes } from "@/api/profile/hooks/useProfile";
import { AppText } from "@/components/ui/AppText";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";
import { navigateBack } from "@/utils/navigation";

const NUM_COLUMNS = 2;
const CARD_RATIO = 1.4;

const initialsOf = (name?: string): string =>
  (name ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

export default function LikedProfilesScreen() {
  const { colors, spacing, width } = useAppTheme();
  const insets = useSafeAreaInsets();
  const query = useSentLikes();
  const profiles = query.data ?? [];

  const gap = spacing.sm;
  const cardWidth = (width - spacing.lg * 2 - gap) / NUM_COLUMNS;
  const cardHeight = cardWidth * CARD_RATIO;

  const openProfile = useCallback((id: string) => {
    selectionHaptic();
    router.push({ pathname: "/screen/profile/[id]", params: { id } });
  }, []);

  const renderItem = useCallback(
    ({ item, index }: { item: ProfileSummary; index: number }) => (
      <LikedCard
        item={item}
        index={index}
        width={cardWidth}
        height={cardHeight}
        onPress={openProfile}
      />
    ),
    [cardWidth, cardHeight, openProfile],
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader
        title="Liked Profiles"
        subtitle={
          profiles.length > 0
            ? `${profiles.length} ${profiles.length === 1 ? "profile" : "profiles"} you liked`
            : undefined
        }
        onBack={() => navigateBack(router)}
      />

      {query.isPending ? (
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap,
            padding: spacing.lg,
          }}
        >
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton
              key={i}
              width={cardWidth}
              height={cardHeight}
              radius={16}
            />
          ))}
        </View>
      ) : query.isError && profiles.length === 0 ? (
        <EmptyState
          icon="cloud-offline-outline"
          title="Couldn't load your likes"
          message="Check your connection and try again."
          actionLabel="Try again"
          onAction={() => void query.refetch()}
        />
      ) : profiles.length === 0 ? (
        <EmptyState
          icon="heart-outline"
          title="No liked profiles yet"
          message="Tap the heart on a profile to like them. They'll appear here."
          actionLabel="Discover matches"
          onAction={() => router.replace("/(tabs)/home")}
        />
      ) : (
        <FlatList
          data={profiles}
          keyExtractor={(item) => item.id}
          numColumns={NUM_COLUMNS}
          columnWrapperStyle={{ gap }}
          contentContainerStyle={{
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.md,
            paddingBottom: insets.bottom + 96,
            gap,
          }}
          refreshControl={
            <RefreshControl
              refreshing={query.isRefetching}
              onRefresh={() => void query.refetch()}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          showsVerticalScrollIndicator={false}
          initialNumToRender={8}
          windowSize={7}
          removeClippedSubviews
          renderItem={renderItem}
        />
      )}
    </View>
  );
}

// ─── Header ──────────────────────────────────────────────────────────────────

function ScreenHeader({
  title,
  subtitle,
  onBack,
}: {
  title: string;
  subtitle?: string;
  onBack: () => void;
}) {
  const { colors, spacing, ms } = useAppTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        paddingTop: insets.top + spacing.xs,
        paddingBottom: spacing.sm,
        paddingHorizontal: spacing.md,
        backgroundColor: colors.background,
        borderBottomWidth: 1,
        borderBottomColor: colors.cardBorder,
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.sm,
      }}
    >
      {/* Layout lives in the inner View so it is never lost on the Pressable. */}
      <Pressable
        onPress={onBack}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
      >
        <View
          style={{
            width: ms(38),
            height: ms(38),
            borderRadius: ms(19),
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.cardBorder,
          }}
        >
          <Ionicons name="arrow-back" size={ms(20)} color={colors.text} />
        </View>
      </Pressable>

      <View style={{ flex: 1 }}>
        <AppText
          accessibilityRole="header"
          numberOfLines={1}
          style={{
            fontFamily: "Poppins_700Bold",
            fontSize: ms(18),
            color: colors.text,
          }}
        >
          {title}
        </AppText>
        {subtitle ? (
          <AppText
            numberOfLines={1}
            style={{ fontSize: ms(12), color: colors.textMuted, marginTop: -2 }}
          >
            {subtitle}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

// ─── Liked Card ───────────────────────────────────────────────────────────────

type LikedCardProps = {
  item: ProfileSummary;
  index: number;
  width: number;
  height: number;
  onPress: (id: string) => void;
};

const LikedCard = memo(function LikedCard({
  item,
  index,
  width,
  height,
  onPress,
}: LikedCardProps) {
  const { spacing, radii, ms } = useAppTheme();

  // Gentle press feedback: a quick eased scale, no bounce.
  const scale = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  const initials = initialsOf(item.name);
  const detail = [item.city, item.occupation].filter(Boolean);

  const label = [
    item.name,
    item.age ? `${item.age} years old` : null,
    item.city,
    item.isOnline ? "online" : null,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <Animated.View
      // Cards fade in one after another; the delay is capped so long lists don't lag.
      entering={FadeIn.duration(280)
        .delay(Math.min(index, 8) * 45)
        .easing(Easing.out(Easing.cubic))}
    >
      <Pressable
        onPress={() => onPress(item.id)}
        onPressIn={() =>
          scale.set(
            withTiming(0.97, {
              duration: 110,
              easing: Easing.out(Easing.quad),
            }),
          )
        }
        onPressOut={() =>
          scale.set(
            withTiming(1, { duration: 160, easing: Easing.out(Easing.quad) }),
          )
        }
        accessibilityRole="button"
        accessibilityLabel={`View profile of ${label}`}
      >
        <Animated.View
          style={[
            {
              width,
              height,
              borderRadius: radii.xl,
              overflow: "hidden",
              backgroundColor: "#c8b4c8",
            },
            pressStyle,
          ]}
        >
          {/* Photo */}
          {item.profilePhoto ? (
            <Image
              source={{ uri: item.profilePhoto }}
              contentFit="cover"
              style={StyleSheet.absoluteFill}
              recyclingKey={item.id}
              transition={200}
              cachePolicy="memory-disk"
            />
          ) : (
            <LinearGradient
              colors={["#FFD6D6", "#FD595C"]}
              style={StyleSheet.absoluteFill}
            >
              <View
                style={{
                  flex: 1,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {initials ? (
                  <AppText
                    style={{
                      fontFamily: "Poppins_700Bold",
                      fontSize: ms(34),
                      lineHeight: ms(46),
                      color: "rgba(255,255,255,0.85)",
                    }}
                  >
                    {initials}
                  </AppText>
                ) : (
                  <Ionicons
                    name="person"
                    size={ms(42)}
                    color="rgba(255,255,255,0.7)"
                  />
                )}
              </View>
            </LinearGradient>
          )}

          {/* Gradient overlay keeps the text readable on any photo */}
          <LinearGradient
            colors={["transparent", "rgba(0,0,0,0.22)", "rgba(0,0,0,0.82)"]}
            locations={[0.25, 0.6, 1]}
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              height: "68%",
            }}
            pointerEvents="none"
          />

          {/* Heart badge */}
          <View
            style={{
              position: "absolute",
              top: ms(8),
              left: ms(8),
              width: ms(28),
              height: ms(28),
              borderRadius: ms(14),
              backgroundColor: "rgba(253,89,92,0.92)",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name="heart" size={ms(14)} color="#fff" />
          </View>

          {/* Online badge */}
          {item.isOnline ? (
            <View
              style={{
                position: "absolute",
                top: ms(8),
                right: ms(8),
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                backgroundColor: "rgba(0,0,0,0.45)",
                borderRadius: radii.pill,
                paddingHorizontal: 7,
                paddingVertical: 3,
                borderWidth: 1,
                borderColor: "rgba(34,197,94,0.6)",
              }}
            >
              <View
                style={{
                  width: ms(6),
                  height: ms(6),
                  borderRadius: ms(3),
                  backgroundColor: "#22C55E",
                }}
              />
              <AppText
                style={{
                  fontSize: ms(9),
                  color: "#fff",
                  fontFamily: "Poppins_500Medium",
                }}
              >
                Online
              </AppText>
            </View>
          ) : null}

          {/* Bottom info */}
          <View
            style={{
              position: "absolute",
              left: spacing.sm,
              right: spacing.sm,
              bottom: spacing.sm,
              gap: 2,
            }}
          >
            <AppText
              numberOfLines={1}
              style={{
                fontFamily: "Poppins_700Bold",
                fontSize: ms(14),
                color: "#fff",
                lineHeight: ms(19),
              }}
            >
              {item.name}
              {item.age ? `, ${item.age}` : ""}
            </AppText>

            {detail.map((text, i) => (
              <View
                key={text}
                style={{ flexDirection: "row", alignItems: "center", gap: 3 }}
              >
                <Ionicons
                  name={
                    i === 0 && item.city
                      ? "location-outline"
                      : "briefcase-outline"
                  }
                  size={ms(10)}
                  color="rgba(255,255,255,0.75)"
                />
                <AppText
                  numberOfLines={1}
                  style={{
                    flex: 1,
                    fontSize: ms(11),
                    lineHeight: ms(15),
                    color: "rgba(255,255,255,0.85)",
                    fontFamily: "Poppins_400Regular",
                  }}
                >
                  {text}
                </AppText>
              </View>
            ))}
          </View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
});
