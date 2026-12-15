import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useCallback } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { PressableOpacity } from '@/components/ui/PressableOpacity';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ProfileSummary } from '@/api/profile/api/profile.type';
import { useSavedProfiles, useUnsaveProfile } from '@/api/profile/hooks/useProfile';
import { FavoriteCard, FAVORITE_CARD_RATIO } from '@/components/profile/FavoriteCard';
import { AppText } from '@/components/ui/AppText';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAppTheme } from '@/theme/useAppTheme';
import { selectionHaptic } from '@/utils/haptic';
import { navigateBack } from '@/utils/navigation';
import { notify } from '@/utils/notify';

const NUM_COLUMNS = 2;

export default function SavedProfilesScreen() {
  const { colors, spacing, width } = useAppTheme();
  const insets = useSafeAreaInsets();
  const savedQuery = useSavedProfiles();
  const unsaveMutation = useUnsaveProfile();
  const profiles = savedQuery.data ?? [];

  const gap = spacing.md;
  const cardWidth = (width - spacing.lg * 2 - gap) / NUM_COLUMNS;

  const openProfile = useCallback((profile: ProfileSummary) => {
    selectionHaptic();
    router.push({ pathname: '/screen/profile/[id]', params: { id: profile.id } });
  }, []);

  const confirmUnsave = useCallback(
    (item: ProfileSummary) => {
      selectionHaptic();
      Alert.alert(
        'Remove from saved?',
        `${item.name} will be removed from your saved profiles.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Remove',
            style: 'destructive',
            onPress: () =>
              unsaveMutation.mutate(item.id, {
                onError: () => notify("Couldn't remove profile", 'Please try again.'),
              }),
          },
        ],
      );
    },
    [unsaveMutation],
  );

  const renderItem = useCallback(
    ({ item, index }: { item: ProfileSummary; index: number }) => (
      <Animated.View
        entering={FadeIn.duration(280).delay(Math.min(index, 6) * 50)}
        style={{ width: cardWidth }}
      >
        <FavoriteCard
          profile={item}
          width={cardWidth}
          actionIcon="bookmark"
          onPress={openProfile}
          onToggleFavorite={confirmUnsave}
        />
      </Animated.View>
    ),
    [cardWidth, openProfile, confirmUnsave],
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader
        title="Saved Profiles"
        subtitle={
          profiles.length > 0
            ? `${profiles.length} saved ${profiles.length === 1 ? 'profile' : 'profiles'}`
            : undefined
        }
        onBack={() => navigateBack(router)}
      />

      {savedQuery.isPending ? (
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap,
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.md,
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
      ) : savedQuery.isError && profiles.length === 0 ? (
        <EmptyState
          icon="cloud-offline-outline"
          title="Couldn't load saved profiles"
          message="Check your connection and try again."
          actionLabel="Try again"
          onAction={() => void savedQuery.refetch()}
        />
      ) : profiles.length === 0 ? (
        <EmptyState
          icon="bookmark-outline"
          title="No saved profiles yet"
          message="Tap the bookmark icon on any profile to save them here."
          actionLabel="Discover matches"
          onAction={() => router.replace('/(tabs)/home')}
        />
      ) : (
        <FlatList
          data={profiles}
          keyExtractor={(item) => item.id}
          numColumns={NUM_COLUMNS}
          columnWrapperStyle={{ gap }}
          renderItem={renderItem}
          refreshControl={
            <RefreshControl
              refreshing={savedQuery.isRefetching}
              onRefresh={() => void savedQuery.refetch()}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          showsVerticalScrollIndicator={false}
          initialNumToRender={6}
          windowSize={7}
          contentContainerStyle={{
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.md,
            paddingBottom: insets.bottom + 96,
            gap,
          }}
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
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: colors.cardBorder,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
      }}
    >
      <PressableOpacity
        onPress={onBack}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        pressedOpacity={0.6}
      >
        <View
          style={{
            width: ms(38),
            height: ms(38),
            borderRadius: ms(19),
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.cardBorder,
          }}
        >
          <Ionicons name="arrow-back" size={ms(20)} color={colors.text} />
        </View>
      </PressableOpacity>

      <View style={{ flex: 1 }}>
        <AppText
          accessibilityRole="header"
          numberOfLines={1}
          style={{
            fontFamily: 'Poppins_700Bold',
            fontSize: ms(19),
            color: colors.text,
            lineHeight: ms(26),
          }}
        >
          {title}
        </AppText>
        {subtitle ? (
          <AppText numberOfLines={1} style={{ fontSize: ms(12), color: colors.textMuted }}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}
