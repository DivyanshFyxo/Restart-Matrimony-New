import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Platform, RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useRestartMeter } from "@/api/profile/hooks/useProfile";
import {
  HomeHeader,
  HomeSkeleton,
  HowItWorks,
  MatchGrid,
  ProfileProgressCard,
  PromoCarousel,
  ProTips,
  QuickActions,
  RecentInteractions,
  ShareAppCard,
  UpgradeCard,
  WelcomeCard,
  type QuickAction,
} from "@/components/home";
import { ProfileRestartMeter } from "@/components/profile";
import { AppText } from "@/components/ui/AppText";
import { EmptyState } from "@/components/ui/EmptyState";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { useHomeFeed } from "@/hooks/queries/useHomeFeed";
import { useHomeActions } from "@/hooks/useHomeActions";
import type { HomeUser } from "@/schemas/home";
import { useAppTheme } from "@/theme/useAppTheme";

const MIN_PHOTOS = 3;

// Must match PremiumTabBar (BAR_HEIGHT = 64). Needed so the floating tab bar
// never covers the last section of the page.
const TAB_BAR_HEIGHT = 64;

function buildQuickActions(
  user: HomeUser,
  actions: ReturnType<typeof useHomeActions>,
): QuickAction[] {
  const list: QuickAction[] = [];
  if (!user.basicInfoCompleted) {
    list.push({
      id: "basic-info",
      title: "Complete Your Basic Details",
      description:
        "Add your essentials so we can suggest the most relevant matches.",
      icon: "person-outline",
      ctaLabel: "Complete",
      onPress: actions.editProfile,
    });
  }
  if (user.kycStatus !== "verified") {
    list.push({
      id: "verify",
      title: "Complete Your Verification",
      description: "Verify your profile so as to improve your profile listing",
      icon: "shield-checkmark",
      ctaLabel: "Verify",
      onPress: actions.completeKyc,
    });
  }
  if (user.photoCount < MIN_PHOTOS) {
    list.push({
      id: "media",
      title: "Add Photos & Videos",
      description: "Upload photos so as your match can understand you more",
      icon: "images",
      ctaLabel: "Upload",
      onPress: actions.uploadMedia,
    });
  }
  return list;
}

// ─── Activity stats strip ────────────────────────────────────────────────────

function ActivityStrip({
  matchCount,
  interactionCount,
  profileCompletion,
}: {
  matchCount: number;
  interactionCount: number;
  profileCompletion: number;
}) {
  const { spacing, radii, ms } = useAppTheme();

  const tiles = [
    {
      icon: "heart" as const,
      value: String(matchCount),
      label: "Matches",
      gradient: ["#FD595C", "#FF8C8E"] as [string, string],
      shadow: "#FD595C",
    },
    {
      icon: "people" as const,
      value: String(interactionCount),
      label: "Interactions",
      gradient: ["#8944FF", "#B47EFF"] as [string, string],
      shadow: "#8944FF",
    },
    {
      icon: "bar-chart" as const,
      value: `${profileCompletion}%`,
      label: "Profile",
      gradient: ["#0EA5E9", "#38BDF8"] as [string, string],
      shadow: "#0EA5E9",
    },
  ];

  const tileRadius = radii.xl + 2;

  return (
    <View
      style={{
        flexDirection: "row",
        marginHorizontal: spacing.lg,
        gap: spacing.sm,
      }}
    >
      {tiles.map((tile) => (
        // FIX (iOS): a shadow and `overflow: "hidden"` on the same view makes
        // iOS cut the shadow away. The shadow now lives on this outer view and
        // the clipping lives on the inner gradient.
        <View
          key={tile.label}
          style={{
            flex: 1,
            borderRadius: tileRadius,
            backgroundColor: tile.gradient[0],
            shadowColor: tile.shadow,
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.25,
            shadowRadius: 12,
            elevation: 6,
          }}
        >
          <LinearGradient
            colors={tile.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              borderRadius: tileRadius,
              paddingVertical: spacing.md,
              paddingHorizontal: spacing.sm,
              alignItems: "center",
              gap: spacing.xxs + 2,
              overflow: "hidden",
            }}
          >
            {/* Decorative circle */}
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                top: -20,
                right: -20,
                width: 60,
                height: 60,
                borderRadius: 30,
                backgroundColor: "rgba(255,255,255,0.15)",
              }}
            />
            <View
              style={{
                width: ms(38),
                height: ms(38),
                borderRadius: ms(12),
                backgroundColor: "rgba(255,255,255,0.25)",
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 1,
                borderColor: "rgba(255,255,255,0.3)",
              }}
            >
              <Ionicons name={tile.icon} size={ms(18)} color="#fff" />
            </View>
            <AppText
              numberOfLines={1}
              style={{
                fontFamily: "Poppins_700Bold",
                fontSize: ms(22),
                // FIX: explicit lineHeight, so Poppins is not clipped on iOS
                lineHeight: ms(32),
                color: "#fff",
                letterSpacing: -0.5,
              }}
            >
              {tile.value}
            </AppText>
            <AppText
              numberOfLines={1}
              style={{
                fontFamily: "Poppins_500Medium",
                fontSize: ms(10),
                lineHeight: ms(15),
                color: "rgba(255,255,255,0.9)",
                letterSpacing: 0.2,
              }}
            >
              {tile.label}
            </AppText>
          </LinearGradient>
        </View>
      ))}
    </View>
  );
}

// ─── Section divider ─────────────────────────────────────────────────────────

function SectionDivider() {
  const { colors, spacing } = useAppTheme();
  // FIX: no more `${colors.text}08` hex-alpha strings. They only work when the
  // colour is a 6-digit hex and silently break for rgb()/named colours.
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: spacing.lg,
        gap: spacing.sm,
      }}
    >
      <View
        style={{
          flex: 1,
          height: 1,
          backgroundColor: colors.border,
          opacity: 0.5,
        }}
      />
      <View
        style={{
          width: 6,
          height: 6,
          borderRadius: 3,
          backgroundColor: colors.primary,
          opacity: 0.3,
        }}
      />
      <View
        style={{
          flex: 1,
          height: 1,
          backgroundColor: colors.border,
          opacity: 0.5,
        }}
      />
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const { colors, spacing, ms } = useAppTheme();
  const insets = useSafeAreaInsets();
  const actions = useHomeActions();
  const { data: apiData, isPending, refetch } = useHomeFeed();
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

  const quickActions = useMemo(
    () => (data ? buildQuickActions(data.user, actions) : []),
    [data, actions],
  );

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

    const { user } = data;
    const needsProfileCompletion =
      !user.basicInfoCompleted || user.profileCompletion < 100;
    let section = 0;
    const next = () => (section += 1);

    return (
      <>
        {/* Full-width banner carousel */}
        <PromoCarousel banners={data.banners} onAction={actions.bannerAction} />

        {/* Primary content stack */}
        <View
          style={{
            gap: spacing.lg,
            marginTop: spacing.lg,
            paddingBottom: spacing.xl,
          }}
        >
          {/* Restart Meter banner */}
          <Reveal index={next()}>
            <View style={{ paddingHorizontal: spacing.lg }}>
              <ProfileRestartMeter
                score={meter?.score}
                level={meter?.level}
                assessed={assessed}
                onPress={() => router.push("/screen/restart-meter")}
              />
            </View>
          </Reveal>

          {/* Activity stats strip */}
          <Reveal index={next()}>
            <ActivityStrip
              matchCount={data.matches.length}
              interactionCount={data.recentInteractions.length}
              profileCompletion={user.profileCompletion}
            />
          </Reveal>

          {/* Profile completion / upgrade card */}
          {needsProfileCompletion ? (
            <Reveal index={next()}>
              <ProfileProgressCard
                completion={user.profileCompletion}
                title={
                  !user.basicInfoCompleted
                    ? "Complete Your Profile"
                    : "Complete Your KYC"
                }
                description={
                  !user.basicInfoCompleted
                    ? "Finish your basic details so we can show better matches for you."
                    : "Completing your KYC helps verify your identity and shows more accurate results."
                }
                ctaLabel={
                  !user.basicInfoCompleted ? "Complete Profile" : "Complete KYC"
                }
                onPress={
                  !user.basicInfoCompleted
                    ? actions.editProfile
                    : actions.completeKyc
                }
              />
            </Reveal>
          ) : user.plan === "free" ? (
            <Reveal index={next()}>
              <View style={{ marginHorizontal: spacing.lg }}>
                <UpgradeCard onPress={actions.upgradePlan} />
              </View>
            </Reveal>
          ) : null}

          {/* Welcome card with stats */}
          <Reveal index={next()}>
            <WelcomeCard
              user={user}
              matchCount={data.matches.length}
              interactionCount={data.recentInteractions.length}
              onEdit={actions.editProfile}
              onLikedProfiles={actions.openLikedProfiles}
              onShareProfile={() => actions.shareProfile(user.name)}
            />
          </Reveal>

          <SectionDivider />

          {/* Recent interactions */}
          <Reveal index={next()}>
            <RecentInteractions
              profiles={data.recentInteractions}
              onProfilePress={actions.openProfile}
              onSeeAll={actions.openRecentActivity}
            />
          </Reveal>
        </View>
        <SectionDivider />

        {/* Perfect Matches */}
        <Reveal index={next()} style={{ marginTop: spacing.lg }}>
          <View
            style={{
              paddingHorizontal: spacing.lg,
              marginBottom: spacing.md,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <SectionHeading highlight="Perfect" title="Matches For You" />
            {data.matches.length > 0 ? (
              <View
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: 999,
                  backgroundColor: colors.primarySoft,
                }}
              >
                <AppText
                  style={{
                    fontFamily: "Poppins_600SemiBold",
                    fontSize: 11,
                    lineHeight: 16,
                    color: colors.primary,
                  }}
                >
                  {data.matches.length}
                </AppText>
              </View>
            ) : null}
          </View>
          {data.matches.length > 0 ? (
            <MatchGrid
              matches={data.matches}
              onPress={actions.openProfile}
              onSendInterest={actions.sendInterest}
            />
          ) : (
            <View style={{ paddingHorizontal: spacing.lg }}>
              <EmptyState
                compact
                icon="heart-outline"
                title="No matches yet"
                message="Complete your profile and we'll start showing people who are right for you."
              />
            </View>
          )}
        </Reveal>
        <SectionDivider />

        {/* How it works */}
        <Reveal index={next()} style={{ marginTop: spacing.lg }}>
          <HowItWorks steps={data.howItWorks} />
        </Reveal>

        {/* Pro Tips */}
        {data.proTips.length > 0 ? (
          <Reveal index={next()} style={{ marginTop: spacing.lg }}>
            <View style={{ paddingHorizontal: spacing.lg }}>
              <SectionHeading highlight="Pro Tips" title="That Change Lives" />
            </View>
            <ProTips tips={data.proTips} onPress={actions.openTip} />
          </Reveal>
        ) : null}

        <View
          style={{
            paddingHorizontal: spacing.lg,
            gap: spacing.lg,
            marginTop: spacing.lg,
          }}
        >
          <QuickActions actions={quickActions} />
          <View>
            <SectionHeading title="Share the app" />
            <ShareAppCard onShare={actions.shareApp} />
          </View>
        </View>
      </>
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
