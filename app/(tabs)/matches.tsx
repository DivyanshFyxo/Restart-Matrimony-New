import { Image } from "expo-image";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { View } from "react-native";
import { useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";

import {
  CARD_PEEK,
  MatchHeader,
  SwipeCard,
  type SwipeDirection,
} from "@/components/matches";
import { DeckSkeleton } from "@/components/matches/DeckSkeleton";
import { CompleteProfilePrompt } from "@/components/matches/CompleteProfilePrompt";
import { EmptyScene } from "@/components/ui/EmptyScene";
import {
  FLOATING_TAB_BAR_HEIGHT,
  floatingTabBarBottomInset,
} from "@/components/ui/PremiumTabBar";
import type { MatchProfile } from "@/components/matches/match.types";
import {
  MAX_SUGGESTIONS,
  useMatchSuggestions,
} from "@/api/matches/hooks/useMatches";
import {
  countMatchFilters,
  NO_MATCH_FILTERS,
} from "@/api/matches/api/matchFilters";
import { useMatchFiltersStore } from "@/api/matches/store/matchFilters.store";
import { useMyProfile } from "@/api/profile/hooks/useProfile";
import type { MatchSuggestion } from "@/api/profile/api/profile.type";
import { likesApi } from "@/api/likes";
import { aiChatApi } from "@/api/aiChat";
import {
  hasHttpStatus,
  isIncompleteProfileError,
} from "@/api/client/errorHandler";
import { queryKeys } from "@/hooks/queries/queryKeys";
import { interactionsApi } from "@/api/interactions";
import { useAppTheme } from "@/theme/useAppTheme";
import { oppositeGender } from "@/utils/gender";
import { notify } from "@/utils/notify";
import {
  computeProfileStrength,
  MIN_DISCOVER_STRENGTH,
} from "@/utils/profileStrength";

/** People asked for at first, and how many more each time. */
const PAGE_SIZE = 20;
/** Ask for more with this many cards left, i.e. after 15 of the first 20. */
const LOAD_MORE_AT = 5;
const NO_SUGGESTIONS: MatchSuggestion[] = [];

export default function MatchesScreen() {
  const { colors, spacing, isTablet } = useAppTheme();
  const insets = useSafeAreaInsets();
  // Clear the floating tab bar (bar + its bottom gap) plus breathing room, so
  // the card never runs underneath it on iOS or Android.
  const cardBottomGap =
    FLOATING_TAB_BAR_HEIGHT +
    floatingTabBarBottomInset(insets.bottom) +
    spacing.lg;
  const router = useRouter();
  const queryClient = useQueryClient();

  const filters = useMatchFiltersStore((state) => state.filters);
  const setFilters = useMatchFiltersStore((state) => state.setFilters);
  const filterCount = countMatchFilters(filters);
  // New filters start again from the first page.
  const [paging, setPaging] = useState({ filters, limit: PAGE_SIZE });
  const limit = paging.filters === filters ? paging.limit : PAGE_SIZE;
  const matchesQuery = useMatchSuggestions(filters, limit);
  const sourceMatches = matchesQuery.data?.items ?? NO_SUGGESTIONS;
  const { data: myProfile } = useMyProfile();
  const suggestedGender = oppositeGender(myProfile?.gender);
  const profiles = useMemo<MatchProfile[]>(
    () =>
      sourceMatches.map(({ profile, matchPercent }) => ({
        id: profile.id,
        name: profile.name,
        age: profile.age ?? 0,
        // Picks the avatar when there is no photo.
        gender: profile.gender,
        profession: profile.occupation ?? "",
        city: profile.city ?? "",
        distanceKm: 0,
        matchPercent: matchPercent ?? profile.matchPercent ?? 0,
        photo: profile.profilePhoto ?? "",
        bio: profile.bio ?? "",
        interests: profile.interests ?? [],
        verified: profile.kycStatus === "verified",
      })),
    [sourceMatches],
  );
  const strength = useMemo(
    () => (myProfile ? computeProfileStrength(myProfile) : null),
    [myProfile],
  );
  const [deck, setDeck] = useState<MatchProfile[]>([]);
  // Cards that were just decided on and are still flying out.
  const [leaving, setLeaving] = useState<MatchProfile[]>([]);
  // How often a card came back after a failed like; gives it a fresh start.
  const [returns, setReturns] = useState<Record<string, number>>({});
  // Cards gone so far. `front` follows it on the UI thread during a swipe.
  const [gone, setGone] = useState(0);
  const front = useSharedValue(0);
  const deckRef = useRef(deck);
  // Swiped people stay out when the list is loaded again; liked ones for good.
  const seenIdsRef = useRef(new Set<string>());
  const likedIdsRef = useRef(new Set<string>());
  const deckFiltersRef = useRef(filters);

  useEffect(() => {
    const restart = deckFiltersRef.current !== filters;
    if (restart) {
      deckFiltersRef.current = filters;
      seenIdsRef.current = new Set(likedIdsRef.current);
    }
    const unseen = profiles.filter(({ id }) => !seenIdsRef.current.has(id));
    setDeck((current) => {
      if (restart) return unseen;
      // Add new people at the back, so the card in front never changes.
      const inDeck = new Set(current.map(({ id }) => id));
      const added = unseen.filter(({ id }) => !inDeck.has(id));
      return added.length > 0 ? [...current, ...added] : current;
    });
    if (restart) setLeaving([]);
  }, [profiles, filters]);

  useEffect(() => {
    deckRef.current = deck;
  }, [deck]);

  // Fetch restart-meter compatibility for a liked profile without blocking
  // the swipe, and store it in React Query cache for /screen/restart-meter.
  const fetchCompatibility = useCallback(
    async (profile: MatchProfile) => {
      try {
        await queryClient.fetchQuery({
          queryKey: queryKeys.compatibility.byUser(profile.id),
          queryFn: () => aiChatApi.getCompatibilityScore(profile.id),
          staleTime: 1000 * 60 * 10,
        });
      } catch {
        // Best-effort here; /screen/restart-meter handles retry/error state.
      }
    },
    [queryClient],
  );

  // The next faces are ready before their cards come into view.
  useEffect(() => {
    const photos = deck
      .slice(3, 6)
      .map(({ photo }) => photo)
      .filter(Boolean);
    if (photos.length > 0) void Image.prefetch(photos).catch(() => false);
  }, [deck]);

  const visibleCards = useMemo(
    () => [
      ...deck
        .slice(0, 3)
        .map((profile, depth) => ({ profile, depth, isLeaving: false }))
        .reverse(),
      ...leaving.map((profile) => ({ profile, depth: 0, isLeaving: true })),
    ],
    [deck, leaving],
  );

  // Saves the like after the card has left. If that fails, the card comes back.
  const saveLike = useCallback(
    async (profile: MatchProfile) => {
      try {
        await likesApi.likeProfile(profile.id);
      } catch (error) {
        // 409 "Record already exists" = already liked, which is fine.
        if (!hasHttpStatus(error, 409)) {
          likedIdsRef.current.delete(profile.id);
          seenIdsRef.current.delete(profile.id);
          setLeaving((current) => current.filter(({ id }) => id !== profile.id));
          setReturns((current) => ({
            ...current,
            [profile.id]: (current[profile.id] ?? 0) + 1,
          }));
          setGone((current) => current - 1);
          front.set(withTiming(Math.round(front.get()) - 1, { duration: 240 }));
          setDeck((current) => [
            profile,
            ...current.filter(({ id }) => id !== profile.id),
          ]);
          notify(
            `Your like for ${profile.name} was not saved`,
            "Their card is back in Discover, so you can try again.",
          );
          return;
        }
      }
      void queryClient.invalidateQueries({ queryKey: queryKeys.home.feed() });
      // The deck already knows about the like, so it is not loaded again now.
      const isDeck = (key: readonly unknown[]) =>
        queryKeys.matches.suggestions().every((part, i) => key[i] === part);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.matches.all,
        predicate: ({ queryKey }) => !isDeck(queryKey),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.matches.suggestions(),
        refetchType: "none",
      });
    },
    [front, queryClient],
  );

  const openRestartMeter = useCallback(
    (profile: MatchProfile) => {
      router.push({
        pathname: "/screen/restart-meter",
        params: {
          userId: profile.id,
          userName: profile.name,
          ...(profile.photo ? { userPhoto: profile.photo } : {}),
        },
      });
    },
    [router],
  );

  const openProfile = useCallback(
    (profile: MatchProfile) => {
      router.push({
        pathname: "/screen/profile/[id]",
        params: { id: profile.id },
      });
    },
    [router],
  );

  const hasMore =
    Boolean(matchesQuery.data?.hasMore) && !matchesQuery.isPlaceholderData;

  // The card starts to leave: the next one comes forward at the same time.
  const handleSwipe = useCallback(
    (profile: MatchProfile, direction: SwipeDirection) => {
      seenIdsRef.current.add(profile.id);
      setLeaving((current) => [...current, profile]);
      setGone((current) => current + 1);
      setDeck((current) => current.filter(({ id }) => id !== profile.id));

      if (direction === "right") {
        likedIdsRef.current.add(profile.id);
        void fetchCompatibility(profile);
        void saveLike(profile);
      } else {
        // Only a note for better suggestions; nothing to tell if it fails.
        void interactionsApi
          .log({
            targetUserId: profile.id,
            interactionType: "VIEW",
            metadata: { source: "matches", swipe: "left" },
          })
          .catch(() => undefined);
      }

      if (deckRef.current.length - 1 <= LOAD_MORE_AT && hasMore) {
        setPaging({
          filters,
          limit: Math.min(limit + PAGE_SIZE, MAX_SUGGESTIONS),
        });
      }
    },
    [fetchCompatibility, saveLike, hasMore, filters, limit],
  );

  // The card is off the screen.
  const handleGone = useCallback(
    (profile: MatchProfile, direction: SwipeDirection) => {
      setLeaving((current) => current.filter(({ id }) => id !== profile.id));
      // Not when the like has failed meanwhile and the card is back.
      if (direction === "right" && likedIdsRef.current.has(profile.id)) {
        openRestartMeter(profile);
      }
    },
    [openRestartMeter],
  );

  const startOver = () => {
    seenIdsRef.current = new Set(likedIdsRef.current);
    setDeck(profiles.filter(({ id }) => !likedIdsRef.current.has(id)));
  };

  const openFilters = () => router.push("/screen/match-filters");

  // Empty deck while the first or the next people are on their way.
  const loading =
    deck.length === 0 &&
    (matchesQuery.isPending || matchesQuery.isPlaceholderData);

  // Coming back from the profile editor: see if the profile is enough now.
  const incomplete = isIncompleteProfileError(matchesQuery.error);
  const recheckRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    recheckRef.current = incomplete ? () => void matchesQuery.refetch() : null;
  });
  useFocusEffect(useCallback(() => recheckRef.current?.(), []));

  const completeProfile = (
    <CompleteProfilePrompt
      strength={strength ?? computeProfileStrength(undefined)}
      detailsMissing={incomplete}
      bottomInset={cardBottomGap}
      refreshing={matchesQuery.isFetching}
      onRefresh={() => void matchesQuery.refetch()}
      onOpenSection={(section) =>
        router.push(`/edit-profile/${section}`)
      }
    />
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        style={{
          flex: 1,
          minHeight: 0,
          width: "100%",
          maxWidth: isTablet ? 720 : undefined,
          alignSelf: "center",
        }}
      >
        <MatchHeader
          filterCount={filterCount}
          onFilterPress={openFilters}
        />

        <View
          style={{
            flex: 1,
            minHeight: 0,
            alignItems: "center",
            paddingHorizontal: spacing.lg,
          }}
        >
          {visibleCards.length > 0 ? (
            <View
              style={{
                flex: 1,
                width: "100%",
                maxWidth: isTablet ? 420 : undefined,
                position: "relative",
                // Room for the two waiting cards that peek out above.
                marginTop: CARD_PEEK * 2 + spacing.md,
                marginBottom: cardBottomGap,
              }}
            >
              {visibleCards.map(({ profile, depth, isLeaving }) => (
                <SwipeCard
                  key={`${profile.id}:${returns[profile.id] ?? 0}`}
                  profile={profile}
                  depth={depth}
                  order={isLeaving ? 0 : gone + depth}
                  front={front}
                  fallbackGender={suggestedGender}
                  isTop={depth === 0 && !isLeaving}
                  leaving={isLeaving}
                  onSwipe={handleSwipe}
                  onGone={handleGone}
                  onProfilePress={openProfile}
                />
              ))}
            </View>
          ) : loading ? (
            <View
              style={{
                flex: 1,
                width: "100%",
                maxWidth: isTablet ? 420 : undefined,
                marginTop: CARD_PEEK * 2 + spacing.md,
                marginBottom: cardBottomGap,
              }}
            >
              <DeckSkeleton />
            </View>
          ) : deck.length === 0 && incomplete ? (
            completeProfile
          ) : matchesQuery.isError && deck.length === 0 ? (
            <EmptyScene
              art="offline"
              title="We lost the connection"
              message="Your matches could not be loaded. Check your internet and try again."
              action={{
                label: "Try again",
                onPress: () => void matchesQuery.refetch(),
                loading: matchesQuery.isFetching,
              }}
              bottomInset={cardBottomGap}
            />
          ) : profiles.length === 0 && filterCount > 0 ? (
            <EmptyScene
              art="search"
              title="No one fits these filters"
              message="Try a wider age range, or remove a filter or two."
              action={{ label: "Change filters", onPress: openFilters }}
              secondaryAction={{
                label: "Clear all filters",
                onPress: () => setFilters(NO_MATCH_FILTERS),
              }}
              bottomInset={cardBottomGap}
            />
          ) : profiles.length === 0 &&
            strength &&
            strength.percent < MIN_DISCOVER_STRENGTH ? (
            completeProfile
          ) : profiles.length === 0 ? (
            <EmptyScene
              art="table"
              title="We're saving you a seat"
              message="There is no one new to show yet. Check back soon for people who suit you."
              action={{
                label: "Check again",
                onPress: () => void matchesQuery.refetch(),
                loading: matchesQuery.isFetching,
              }}
              bottomInset={cardBottomGap}
            />
          ) : (
            <EmptyScene
              art="cards"
              title="You've met everyone for now"
              message="New people join every day. Until then, you can go through these profiles again."
              action={{ label: "See them again", onPress: startOver }}
              bottomInset={cardBottomGap}
            />
          )}
        </View>
      </View>
    </View>
  );
}
