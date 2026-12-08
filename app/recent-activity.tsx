import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { InteractionCard } from '@/components/home/RecentInteractions';
import { AppText } from '@/components/ui/AppText';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { Skeleton } from '@/components/ui/Skeleton';
import { useHomeFeed } from '@/hooks/queries/useHomeFeed';
import { useHomeActions } from '@/hooks/useHomeActions';
import type { ProfileSummary } from '@/schemas/home';
import { useAppTheme } from '@/theme/useAppTheme';
import { selectionHaptic } from '@/utils/haptic';
import { navigateBack } from '@/utils/navigation';
import { calculateCardWidth } from '@/utils/layout';

const COLUMNS = 2;

type FilterId = 'ALL' | 'LIKE' | 'VIEW' | 'SAVE' | 'INTEREST';

const FILTERS: { id: FilterId; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'LIKE', label: 'Likes' },
  { id: 'VIEW', label: 'Views' },
  { id: 'SAVE', label: 'Saved' },
  { id: 'INTEREST', label: 'Interests' },
];

function matchesFilter(profile: ProfileSummary, filter: FilterId): boolean {
  if (filter === 'ALL') return true;
  const type = profile.interactionType ?? '';
  if (filter === 'INTEREST') {
    return (
      type === 'INTEREST_SENT' ||
      type === 'INTEREST_RECEIVED' ||
      type === 'INTEREST_ACCEPTED'
    );
  }
  return type === filter;
}

export default function RecentActivityScreen() {
  const { colors, spacing, radii, ms, isDark, width } = useAppTheme();
  const insets = useSafeAreaInsets();
  const actions = useHomeActions();
  const { data, isPending, isError, refetch, isRefetching } = useHomeFeed();

  const [activeFilter, setActiveFilter] = useState<FilterId>('ALL');

  const gap = spacing.md;
  const cardWidth = calculateCardWidth({
    width,
    horizontalPadding: spacing.lg * 2,
    gap,
  });
  const cardHeight = Math.round(cardWidth * 1.28);

  const interactions = useMemo(() => data?.recentInteractions ?? [], [data]);

  const counts = useMemo(() => {
    const map: Record<FilterId, number> = {
      ALL: interactions.length,
      LIKE: 0,
      VIEW: 0,
      SAVE: 0,
      INTEREST: 0,
    };
    for (const item of interactions) {
      if (item.interactionType === 'LIKE') map.LIKE += 1;
      else if (item.interactionType === 'VIEW') map.VIEW += 1;
      else if (item.interactionType === 'SAVE') map.SAVE += 1;
      else if (
        item.interactionType === 'INTEREST_SENT' ||
        item.interactionType === 'INTEREST_RECEIVED' ||
        item.interactionType === 'INTEREST_ACCEPTED'
      ) {
        map.INTEREST += 1;
      }
    }
    return map;
  }, [interactions]);

  const filtered = useMemo(
    () => interactions.filter((item) => matchesFilter(item, activeFilter)),
    [interactions, activeFilter],
  );

  const goBack = () => navigateBack(router);

  const header = (
    <View
      style={{
        paddingTop: insets.top + spacing.xs,
        paddingHorizontal: spacing.md,
        paddingBottom: spacing.sm,
        backgroundColor: colors.background,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.xs,
        }}
      >
        <IconButton
          icon="chevron-back"
          tone="ghost"
          accessibilityLabel="Go back"
          onPress={goBack}
        />

        <View style={{ flex: 1 }}>
          <AppText variant="h3" accessibilityRole="header">
            Recent Activity
          </AppText>
          <AppText variant="caption" color="textMuted">
            {interactions.length > 0
              ? `${interactions.length} ${interactions.length === 1 ? 'person' : 'people'} interacted with you`
              : 'People who viewed, liked or saved your profile'}
          </AppText>
        </View>

        {interactions.length > 0 ? (
          <View
            style={{
              paddingHorizontal: spacing.sm + 2,
              paddingVertical: spacing.xxs + 2,
              borderRadius: radii.pill,
              backgroundColor: colors.primarySoft,
            }}
          >
            <AppText
              style={{
                fontFamily: 'Poppins_600SemiBold',
                fontSize: ms(12),
                color: colors.primary,
              }}
            >
              {interactions.length}
            </AppText>
          </View>
        ) : null}
      </View>

      {interactions.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            paddingTop: spacing.sm + 2,
            paddingBottom: spacing.xxs,
            paddingHorizontal: spacing.xs,
            gap: spacing.xs + 2,
          }}
        >
          {FILTERS.map((filter) => {
            const count = counts[filter.id];
            if (filter.id !== 'ALL' && count === 0) return null;
            const selected = activeFilter === filter.id;

            return (
              <Pressable
                key={filter.id}
                onPress={() => {
                  selectionHaptic();
                  setActiveFilter(filter.id);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  paddingHorizontal: spacing.md,
                  paddingVertical: spacing.xs + 1,
                  borderRadius: radii.pill,
                  backgroundColor: selected
                    ? colors.primary
                    : isDark
                      ? colors.card
                      : colors.surface,
                  borderWidth: 1,
                  borderColor: selected ? colors.primary : colors.border,
                  opacity: pressed ? 0.85 : 1,
                })}
              >
                <AppText
                  style={{
                    fontFamily: 'Poppins_600SemiBold',
                    fontSize: ms(12),
                    color: selected ? colors.textInverse : colors.text,
                  }}
                >
                  {filter.label}
                </AppText>
                <AppText
                  style={{
                    fontFamily: 'Poppins_500Medium',
                    fontSize: ms(11),
                    color: selected ? 'rgba(255,255,255,0.85)' : colors.textMuted,
                  }}
                >
                  {count}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}
    </View>
  );

  if (isPending && !data) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        {header}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap, padding: spacing.lg }}>
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} width={cardWidth} height={cardHeight} radius={radii.xl} />
          ))}
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {header}
      <Animated.FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        numColumns={COLUMNS}
        columnWrapperStyle={{ gap }}
        itemLayoutAnimation={LinearTransition.springify().damping(18)}
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.md,
          paddingBottom: insets.bottom + spacing.xxl,
          gap,
          flexGrow: 1,
        }}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        renderItem={({ item, index }) => (
          <Animated.View entering={FadeIn.delay(Math.min(index, 8) * 45)}>
            <InteractionCard
              profile={item}
              width={cardWidth}
              onPress={actions.openProfile}
            />
          </Animated.View>
        )}
        ListEmptyComponent={
          isError ? (
            <EmptyState
              icon="cloud-offline-outline"
              title="Couldn't load recent activity"
              message="Check your connection, then pull down to refresh."
              actionLabel="Retry"
              onAction={() => void refetch()}
            />
          ) : activeFilter !== 'ALL' ? (
            <EmptyState
              icon="filter-outline"
              title="Nothing in this category"
              message="Try switching back to All to view every interaction."
              actionLabel="Show all"
              onAction={() => setActiveFilter('ALL')}
            />
          ) : (
            <EmptyState
              icon="people-outline"
              title="No recent activity yet"
              message="When someone views, likes or saves your profile, they will show up here."
              actionLabel="Back to Home"
              onAction={goBack}
            />
          )
        }
      />
    </View>
  );
}
