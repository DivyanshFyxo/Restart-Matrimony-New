import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useCallback } from "react";
import { FlatList, Pressable, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { ProfileSummary } from "@/api/profile/api/profile.type";
import { useSentLikes } from "@/api/profile/hooks/useProfile";
import { FavoriteCard, FAVORITE_CARD_RATIO } from "@/components/profile/FavoriteCard";
import { AppText } from "@/components/ui/AppText";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";
import { navigateBack } from "@/utils/navigation";

const NUM_COLUMNS = 2;

export default function LikedProfilesScreen() {
  const { colors, spacing, width } = useAppTheme();
  const insets = useSafeAreaInsets();
  const query = useSentLikes();
  const profiles = query.data ?? [];

  const gap = spacing.md;
  const cardWidth = (width - spacing.lg * 2 - gap) / NUM_COLUMNS;

  const openProfile = useCallback((profile: ProfileSummary) => {
    selectionHaptic();
    router.push({ pathname: "/screen/profile/[id]", params: { id: profile.id } });
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: ProfileSummary }) => (
      <FavoriteCard profile={item} width={cardWidth} onPress={openProfile} />
    ),
    [cardWidth, openProfile],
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
              height={cardWidth * FAVORITE_CARD_RATIO}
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

