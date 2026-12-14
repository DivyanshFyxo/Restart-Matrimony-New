import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";

import {
  MatchHeader,
  MatchOverlay,
  SwipeCard,
  type SwipeDirection,
  type SwipeRequest,
} from "@/components/matches";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  FLOATING_TAB_BAR_HEIGHT,
  floatingTabBarBottomInset,
} from "@/components/ui/PremiumTabBar";
import { Skeleton } from "@/components/ui/Skeleton";
import type { MatchProfile } from "@/components/matches/match.types";
import { useMatchSuggestions } from "@/api/matches/hooks/useMatches";
import { likesApi } from "@/api/likes";
import { aiChatApi } from "@/api/aiChat";
import { hasHttpStatus } from "@/api/client/errorHandler";
import { queryKeys } from "@/hooks/queries/queryKeys";
import { interactionsApi } from "@/api/interactions";
import { useAppTheme } from "@/theme/useAppTheme";
import { useMatchesStore } from "@/api/matches/store/matches.store";
import { successNotificationHaptic } from "@/utils/haptic";
import { notify } from "@/utils/notify";

export default function MatchesScreen() {
  const { colors, spacing, isTablet } = useAppTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const queryClient = useQueryClient();

  const matchesQuery = useMatchSuggestions();
  const storedMatches = useMatchesStore((state) => state.bestMatches);
  const sourceMatches = matchesQuery.data?.items ?? storedMatches;
  const profiles = useMemo<MatchProfile[]>(
    () =>
      sourceMatches.map(({ profile, matchPercent }) => ({
        id: profile.id,
        name: profile.name,
        age: profile.age ?? 0,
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
  const [deck, setDeck] = useState<MatchProfile[]>([]);
  const [request, setRequest] = useState<SwipeRequest | null>(null);
  const [matched, setMatched] = useState<MatchProfile | null>(null);
  const [compatibilityById, setCompatibilityById] = useState<Record<string, number>>({});
  const token = useRef(0);
  const deckRef = useRef(deck);
  const initialDeckRef = useRef<MatchProfile[]>([]);
  const confirmedMatchIdsRef = useRef(new Set<string>());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    initialDeckRef.current = profiles;
    confirmedMatchIdsRef.current.clear();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initialize swipe deck when server results arrive
    setDeck(profiles);
    setMatched(null);
    setRequest(null);
    setBusy(false);
  }, [profiles]);

  useEffect(() => {
    deckRef.current = deck;
  }, [deck]);

  // Fetch restart-meter compatibility for a liked profile without blocking
  // the swipe, and store it in React Query cache for /screen/restart-meter.
  const fetchCompatibility = useCallback(
    async (profile: MatchProfile) => {
      try {
        const result = await queryClient.fetchQuery({
          queryKey: queryKeys.compatibility.byUser(profile.id),
          queryFn: () => aiChatApi.getCompatibilityScore(profile.id),
          staleTime: 1000 * 60 * 10,
        });
        if (typeof result?.overallScore !== "number") return;
        const percentage = Math.round(result.overallScore);
        setCompatibilityById((prev) =>
          prev[profile.id] === percentage
            ? prev
            : { ...prev, [profile.id]: percentage },
        );
      } catch {
        // Best-effort here; /screen/restart-meter handles retry/error state.
      }
    },
    [queryClient],
  );

  const visibleCards = useMemo(
    () =>
      deck
        .slice(0, 3)
        .map((profile, depth) => ({ profile, depth }))
        .reverse(),
    [deck],
  );

  // Called from the card's worklet via runOnJS once a drag decides the direction.
  const requestSwipe = useCallback(
    async (direction: SwipeDirection) => {
      const profile = deckRef.current[0];
      if (!profile || busy) return;
      setBusy(true);
      try {
        if (direction === "right") {
          try {
            const result = await likesApi.likeProfile(profile.id);
            if (result.isMutual) confirmedMatchIdsRef.current.add(profile.id);
          } catch (error) {
            // 409 "Record already exists" = this profile was already liked
            // (e.g. deck restarted). Treat as success silently: no toast,
            // the swipe still goes through.
            if (!hasHttpStatus(error, 409)) throw error;
          }
          void fetchCompatibility(profile);
          // Invalidate home feed + matches so the home page reflects the like on refresh/navigate.
          void queryClient.invalidateQueries({
            queryKey: queryKeys.home.feed(),
          });
          void queryClient.invalidateQueries({
            queryKey: queryKeys.matches.all,
          });
        } else {
          await interactionsApi.log({
            targetUserId: profile.id,
            interactionType: "VIEW",
            metadata: { source: "matches", swipe: "left" },
          });
        }
      } catch {
        notify(
          direction === "right"
            ? "Could not like this profile"
            : "Could not skip this profile",
          "Please try again.",
        );
        setBusy(false);
        return;
      }
      token.current += 1;
      setRequest({ cardId: profile.id, direction, token: token.current });
      setBusy(false);
    },
    [busy, queryClient, fetchCompatibility],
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

  // Called from the card's exit animation once the card is off screen.
  const handleSwiped = useCallback(
    (direction: SwipeDirection) => {
      const profile = deckRef.current[0];
      if (!profile) return;

      setDeck((current) => current.slice(1));
      setRequest(null);

      if (direction === "right") {
        successNotificationHaptic();
        if (confirmedMatchIdsRef.current.delete(profile.id)) {
          setMatched(profile);
        } else {
          openRestartMeter(profile);
        }
      }
    },
    [openRestartMeter],
  );

  const startOver = () => {
    setDeck(initialDeckRef.current);
    setMatched(null);
    setRequest(null);
    token.current = 0;
  };

  const goToMessages = useCallback(() => {
    setMatched(null);
    router.push("/messages");
  }, [router]);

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
        <MatchHeader count={deck.length} />

        <View
          style={{
            flex: 1,
            minHeight: 0,
            alignItems: "center",
            paddingHorizontal: spacing.lg,
          }}
        >
          {matchesQuery.isPending ? (
            <View
              style={{
                flex: 1,
                width: "100%",
                maxWidth: isTablet ? 460 : undefined,
                paddingTop: spacing.md,
                paddingBottom: spacing.lg,
                gap: spacing.lg,
              }}
            >
              <Skeleton
                style={{ flex: 1, minHeight: 420 }}
                height={420}
                radius={28}
              />
              <View style={{ gap: spacing.sm, paddingHorizontal: spacing.xs }}>
                <Skeleton width="58%" height={18} />
                <Skeleton width="38%" height={14} />
              </View>
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "center",
                  alignItems: "center",
                  gap: spacing.xl,
                  paddingTop: spacing.sm,
                }}
              >
                <Skeleton width={58} height={58} radius={29} />
                <Skeleton width={72} height={72} radius={36} />
                <Skeleton width={58} height={58} radius={29} />
              </View>
            </View>
          ) : matchesQuery.isError ? (
            <View style={{ flex: 1, justifyContent: "center" }}>
              <EmptyState
                icon="cloud-offline-outline"
                title="Could not load matches"
                message="Check your connection and try again."
                actionLabel="Try again"
                onAction={() => void matchesQuery.refetch()}
              />
            </View>
          ) : deck.length > 0 ? (
            <View
              style={{
                flex: 1,
                width: "100%",
                maxWidth: isTablet ? 420 : undefined,
                position: "relative",
                // Clear the floating tab bar (bar + its bottom gap) plus breathing
                // room, so the card never runs underneath it on iOS or Android.
                marginBottom:
                  FLOATING_TAB_BAR_HEIGHT +
                  floatingTabBarBottomInset(insets.bottom) +
                  spacing.lg,
              }}
            >
              {visibleCards.map(({ profile, depth }) => (
                <SwipeCard
                  key={profile.id}
                  profile={profile}
                  depth={depth}
                  isTop={depth === 0}
                  request={request}
                  onRequestSwipe={requestSwipe}
                  onSwiped={handleSwiped}
                  onProfilePress={() => {
                    router.push({
                      pathname: "/screen/profile/[id]",
                      params: { id: profile.id },
                    });
                  }}
                />
              ))}
            </View>
          ) : profiles.length === 0 ? (
            <View style={{ flex: 1, justifyContent: "center" }}>
              <EmptyState
                icon="heart-outline"
                title="No matches yet"
                message="New recommendations will appear here based on your profile and preferences. Check back soon."
                actionLabel="Refresh matches"
                onAction={() => void matchesQuery.refetch()}
                loading={matchesQuery.isFetching}
              />
            </View>
          ) : (
            <View style={{ flex: 1, justifyContent: "center" }}>
              <EmptyState
                icon="sparkles-outline"
                title="You're all caught up"
                message="You've seen all recommended profiles for now. Check back later for new matches or review them again."
                actionLabel="Start over"
                onAction={startOver}
              />
            </View>
          )}
        </View>
      </View>

      {matched ? (
        <MatchOverlay
          profile={matched}
          compatibilityPercent={compatibilityById[matched.id]}
          onKeepSwiping={() => setMatched(null)}
          onMessages={goToMessages}
          onViewCompatibility={() => {
            const target = matched;
            setMatched(null);
            openRestartMeter(target);
          }}
        />
      ) : null}
    </View>
  );
}
