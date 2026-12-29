import { useCallback, useState } from "react";
import { Platform, RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useMyProfile, useRestartMeter } from "@/api/profile/hooks/useProfile";
import {
  HomeGreeting,
  HomeHeader,
  HomeSkeleton,
  HowItWorks,
  MatchGrid,
  NoMatchesCard,
  PromoCarousel,
  ProTips,
  RecentInteractions,
  ShareAppCard,
  UpgradeCard,
  type HomeShortcut,
} from "@/components/home";
import { ProfileRestartMeter } from "@/components/profile";
import { EmptyState } from "@/components/ui/EmptyState";
import { Reveal } from "@/components/ui/Reveal";
import { SeeAllButton } from "@/components/ui/SeeAllButton";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ARTICLES } from "@/content/homeTips";
import { useHomeFeed } from "@/hooks/queries/useHomeFeed";
import { useHomeActions } from "@/hooks/useHomeActions";
import { useAppTheme } from "@/theme/useAppTheme";
import { oppositeGender } from "@/utils/gender";

// Must match PremiumTabBar (BAR_HEIGHT = 64). Needed so the floating tab bar
// never covers the last section of the page.
const TAB_BAR_HEIGHT = 64;

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const { colors, spacing, ms } = useAppTheme();
  const insets = useSafeAreaInsets();
  const actions = useHomeActions();
  const { data: apiData, isPending, refetch } = useHomeFeed();
  const { data: myProfile } = useMyProfile();
  const meterQuery = useRestartMeter();
  const meter = meterQuery.data;
  const assessed =
    Boolean(meter?.assessmentCompleted) && typeof meter?.score === "number";

  const data = apiData;
  // Spinner only for an explicit pull-to-refresh — tab switches and focus
  // refetches update silently from cache, like WhatsApp/Instagram.
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  const shortcuts: HomeShortcut[] = [
    {
      id: "liked",
      label: "Liked",
      icon: "heart",
      onPress: actions.openLikedProfiles,
    },
    {
      id: "saved",
      label: "Saved",
      icon: "bookmark",
      onPress: actions.openSavedProfiles,
    },
    {
      id: "interests",
      label: "Interests",
      icon: "letter",
      onPress: actions.openInterests,
    },
    {
      id: "share",
      label: "Share",
      icon: "share",
      onPress: () => {
        if (data) actions.shareProfile(data.user.name);
      },
    },
  ];

  // Space for the floating tab bar (same maths as PremiumTabBar).
  const tabBarGap =
    Platform.OS === "ios"
      ? Math.max(insets.bottom - 16, 8)
      : Math.max(insets.bottom + 5, 5);
  const scrollBottomSpace = TAB_BAR_HEIGHT + tabBarGap + spacing.lg;

  const renderBody = () => {
    if (isPending && !data) return <HomeSkeleton />;
    if (!data) {
      return (
        <View
          style={{
            minHeight: ms(420),
            justifyContent: "center",
            padding: spacing.lg,
          }}
        >
          <EmptyState
            compact
            icon="cloud-offline-outline"
            title="Couldn't load your home feed"
            message="Check your connection, then try again."
            actionLabel="Try again"
            onAction={() => void refetch()}
          />
        </View>
      );
    }

    const { user, matches } = data;

    return (
      <View style={{ gap: spacing.xl }}>
        <PromoCarousel banners={data.banners} onAction={actions.bannerAction} />

        <Reveal index={0}>
          <HomeGreeting
            name={myProfile?.fullName || user.name}
            // The profile is fresher than the feed right after a photo change.
            photo={
              myProfile?.profilePhoto ||
              (typeof user.avatar === "string" ? user.avatar : undefined)
            }
            gender={myProfile?.gender}
            shortcuts={shortcuts}
            onOpenProfile={actions.openMyProfile}
          />
        </Reveal>

        <Reveal index={2}>
          <View style={{ paddingHorizontal: spacing.lg }}>
            <SectionHeading
              title="Matches for you"
              right={
                matches.length > 0 ? (
                  <SeeAllButton onPress={actions.openDiscover} />
                ) : undefined
              }
            />
          </View>
          {matches.length > 0 ? (
            <MatchGrid
              matches={matches.map((match) => ({
                ...match,
                gender: match.gender ?? oppositeGender(myProfile?.gender),
              }))}
              onPress={actions.openProfile}
              onSendInterest={actions.sendInterest}
            />
          ) : (
            <View style={{ paddingHorizontal: spacing.lg }}>
              <NoMatchesCard onDiscover={actions.openDiscover} />
            </View>
          )}
        </Reveal>

        <Reveal index={3}>
          <View style={{ paddingHorizontal: spacing.lg }}>
            <ProfileRestartMeter
              score={meter?.score}
              level={meter?.level}
              assessed={assessed}
              onPress={actions.openRestartMeter}
            />
          </View>
        </Reveal>

        {data.recentInteractions.length > 0 ? (
          <Reveal index={4}>
            <RecentInteractions
              profiles={data.recentInteractions}
              onProfilePress={actions.openProfile}
              onSeeAll={actions.openRecentActivity}
            />
          </Reveal>
        ) : null}

        {/* The app's own picture tips, then any the API adds */}
        <Reveal index={5}>
          <View style={{ paddingHorizontal: spacing.lg }}>
            <SectionHeading title="Tips for a good start" />
          </View>
          <ProTips
            tips={[...ARTICLES, ...data.proTips]}
            onPress={actions.openTip}
          />
        </Reveal>

        {data.howItWorks.length > 0 ? (
          <Reveal index={6}>
            <HowItWorks steps={data.howItWorks} />
          </Reveal>
        ) : null}

        <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md }}>
          {user.plan === "free" ? (
            <UpgradeCard onPress={actions.upgradePlan} />
          ) : null}
          <ShareAppCard
            onShare={actions.shareApp}
            onWhatsApp={actions.shareOnWhatsApp}
          />
        </View>
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <HomeHeader
        onMenuPress={actions.openMenu}
        onNotificationPress={actions.openNotifications}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: scrollBottomSpace }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void onRefresh()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {renderBody()}
      </ScrollView>
    </View>
  );
}
