import { router } from 'expo-router';
import { RefreshControl, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FavoriteCard, FAVORITE_CARD_RATIO } from '@/components/profile/FavoriteCard';
import { AppText } from '@/components/ui/AppText';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { Skeleton } from '@/components/ui/Skeleton';
import { useFavorites, useToggleFavorite } from '@/hooks/queries/useFavorites';
import { useHomeActions } from '@/hooks/useHomeActions';
import type { ProfileSummary } from '@/schemas/home';
import { useAppTheme } from '@/theme/useAppTheme';
import { navigateBack } from '@/utils/navigation';
import { calculateCardWidth } from '@/utils/layout';
import { comingSoon } from '@/utils/notify';

const COLUMNS = 2;

export default function FavoritesScreen() {
  const { colors, spacing, width } = useAppTheme();
  const insets = useSafeAreaInsets();
  const actions = useHomeActions();
  const { data, isPending, isError, refetch, isRefetching } = useFavorites();
  const toggle = useToggleFavorite();

  const gap = spacing.md;
  const cardWidth = calculateCardWidth({
    width,
    horizontalPadding: spacing.lg * 2,
    gap,
  });

  const goBack = () => navigateBack(router);
  const toggleFavorite = (profile: ProfileSummary) => toggle.mutate({ profile, favorite: !profile.isFavorite });

  const header = (
    <View
      style={{
        paddingTop: insets.top + spacing.xs,
        paddingHorizontal: spacing.md,
        paddingBottom: spacing.sm,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        backgroundColor: colors.background,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: colors.cardBorder,
      }}
    >
      <IconButton icon="chevron-back" tone="ghost" accessibilityLabel="Go back" onPress={goBack} />
      <AppText
        variant="h3"
        accessibilityRole="header"
        style={{ flex: 1, fontFamily: 'Poppins_700Bold' }}
      >
        Favorite
      </AppText>
      <IconButton icon="ellipsis-horizontal" tone="ghost" accessibilityLabel="More options" onPress={() => comingSoon('Favourite options')} />
    </View>
  );

  if (isPending) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        {header}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap, paddingHorizontal: spacing.lg }}>
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton
              key={i}
              width={cardWidth}
              height={cardWidth * FAVORITE_CARD_RATIO}
              radius={16}
            />
          ))}
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {header}
      <Animated.FlatList
        data={data ?? []}
        keyExtractor={(p) => p.id}
        numColumns={COLUMNS}
        columnWrapperStyle={{ gap }}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxxl, gap, flexGrow: 1 }}
        itemLayoutAnimation={LinearTransition.springify().damping(18)}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} tintColor={colors.primary} colors={[colors.primary]} />
        }
        renderItem={({ item, index }) => (
          <Animated.View entering={FadeIn.delay(Math.min(index, 6) * 60)}>
            <FavoriteCard
              profile={item}
              width={cardWidth}
              active
              onPress={actions.openProfile}
              onToggleFavorite={toggleFavorite}
            />
          </Animated.View>
        )}
        ListEmptyComponent={
          isError ? (
            <EmptyState
              icon="cloud-offline-outline"
              title="Couldn’t load favourites"
              message="Pull to refresh or try again."
              actionLabel="Retry"
              onAction={() => void refetch()}
            />
          ) : (
            <EmptyState
              icon="heart-outline"
              title="No favourites yet"
              message="Tap the heart on a profile to save it here."
              actionLabel="Discover matches"
              onAction={() => router.replace('/home')}
            />
          )
        }
      />
    </View>
  );
}
