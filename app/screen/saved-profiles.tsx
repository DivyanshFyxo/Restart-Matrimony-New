import { router } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, RefreshControl, View } from "react-native";
import Animated, { FadeOut, LinearTransition } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { ProfileSummary } from "@/api/profile/api/profile.type";
import {
  useSavedProfiles,
  useUnsaveProfile,
} from "@/api/profile/hooks/useProfile";
import {
  PeopleHeader,
  PeopleMessage,
  PersonRow,
  PersonRowsSkeleton,
} from "@/components/people";
import { AppIcon } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { PressableOpacity } from "@/components/ui/PressableOpacity";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";
import { openDiscover } from "@/utils/navigation";
import { notify } from "@/utils/notify";

/** A shortlist to compare: one person per row, with the facts next to the photo. */
export default function SavedProfilesScreen() {
  const { colors, spacing, ms } = useAppTheme();
  const insets = useSafeAreaInsets();
  const savedQuery = useSavedProfiles();
  const { mutate: unsave } = useUnsaveProfile();
  const profiles = savedQuery.data ?? [];

  // Spinner only for a pull, not for quiet background updates.
  const [refreshing, setRefreshing] = useState(false);
  const refresh = async () => {
    setRefreshing(true);
    await savedQuery.refetch();
    setRefreshing(false);
  };

  const openProfile = useCallback((profile: ProfileSummary) => {
    selectionHaptic();
    router.push({
      pathname: "/screen/profile/[id]",
      params: { id: profile.id },
    });
  }, []);

  const confirmUnsave = useCallback(
    (profile: ProfileSummary) => {
      selectionHaptic();
      Alert.alert(
        "Remove from saved?",
        `${profile.name} will be removed from your saved profiles.`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Remove",
            style: "destructive",
            onPress: () =>
              unsave(profile.id, {
                onError: () =>
                  notify("Couldn't remove profile", "Please try again."),
              }),
          },
        ],
      );
    },
    [unsave],
  );

  const renderItem = useCallback(
    ({ item }: { item: ProfileSummary }) => (
      <Animated.View exiting={FadeOut.duration(160)}>
        <PersonRow
          profile={item}
          onPress={openProfile}
          trailing={
            <PressableOpacity
              onPress={() => confirmUnsave(item)}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${item.name} from saved`}
              style={{
                width: ms(40),
                height: ms(44),
                alignItems: "flex-end",
                justifyContent: "center",
              }}
            >
              <AppIcon
                name="bookmark-filled"
                size={ms(26)}
                color={colors.primary}
              />
            </PressableOpacity>
          }
        />
      </Animated.View>
    ),
    [colors.primary, confirmUnsave, ms, openProfile],
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <PeopleHeader title="Saved" />

      {savedQuery.isPending ? (
        <PersonRowsSkeleton />
      ) : savedQuery.isError && profiles.length === 0 ? (
        <PeopleMessage
          art="letter"
          title="Couldn't load your saved list"
          message="Check your connection and try again."
          actionLabel="Try again"
          onAction={() => void savedQuery.refetch()}
        />
      ) : profiles.length === 0 ? (
        <PeopleMessage
          art="coffee"
          title="Your shortlist is empty"
          message="Not sure yet? Tap the bookmark on a profile and come back to it here."
          actionLabel="Browse profiles"
          onAction={openDiscover}
        />
      ) : (
        <Animated.FlatList
          data={profiles}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          itemLayoutAnimation={LinearTransition.duration(220)}
          ListHeaderComponent={
            <AppText color="textMuted">
              {profiles.length === 1
                ? "1 person on your shortlist"
                : `${profiles.length} people on your shortlist`}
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
          contentContainerStyle={{
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.sm,
            paddingBottom: insets.bottom + spacing.xl,
          }}
        />
      )}
    </View>
  );
}
