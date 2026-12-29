import { router } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { ProfileSummary } from "@/api/profile/api/profile.type";
import { useSentLikes } from "@/api/profile/hooks/useProfile";
import {
  PeopleHeader,
  PeopleMessage,
  PersonTile,
  PersonTilesSkeleton,
} from "@/components/people";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";
import { openDiscover } from "@/utils/navigation";

const COLUMNS = 2;

/** Everyone you liked, as an album: photo first, name underneath. */
export default function LikedProfilesScreen() {
  const { colors, spacing, width } = useAppTheme();
  const insets = useSafeAreaInsets();
  const query = useSentLikes();
  const profiles = query.data ?? [];

  const gap = spacing.md;
  const tileWidth = (width - spacing.lg * 2 - gap) / COLUMNS;

  // Spinner only for a pull, not for quiet background updates.
  const [refreshing, setRefreshing] = useState(false);
  const refresh = async () => {
    setRefreshing(true);
    await query.refetch();
    setRefreshing(false);
  };

  const openProfile = useCallback((profile: ProfileSummary) => {
    selectionHaptic();
    router.push({
      pathname: "/screen/profile/[id]",
      params: { id: profile.id },
    });
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: ProfileSummary }) => (
      <PersonTile profile={item} width={tileWidth} onPress={openProfile} />
    ),
    [tileWidth, openProfile],
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <PeopleHeader title="Liked" />

      {query.isPending ? (
        <PersonTilesSkeleton width={tileWidth} gap={gap} />
      ) : query.isError && profiles.length === 0 ? (
        <PeopleMessage
          art="letter"
          title="Couldn't load your likes"
          message="Check your connection and try again."
          actionLabel="Try again"
          onAction={() => void query.refetch()}
        />
      ) : profiles.length === 0 ? (
        <PeopleMessage
          art="heart"
          title="No likes yet"
          message="When someone catches your eye, tap the heart. You will find them here."
          actionLabel="Browse profiles"
          onAction={openDiscover}
        />
      ) : (
        <FlatList
          data={profiles}
          keyExtractor={(item) => item.id}
          numColumns={COLUMNS}
          columnWrapperStyle={{ gap }}
          renderItem={renderItem}
          ListHeaderComponent={
            <AppText color="textMuted" style={{ marginBottom: -spacing.sm }}>
              {profiles.length === 1
                ? "You liked 1 person"
                : `You liked ${profiles.length} people`}
            </AppText>
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void refresh()}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          showsVerticalScrollIndicator={false}
          initialNumToRender={6}
          windowSize={7}
          contentContainerStyle={{
            gap: spacing.xl,
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.sm,
            paddingBottom: insets.bottom + spacing.xl,
          }}
        />
      )}
    </View>
  );
}
