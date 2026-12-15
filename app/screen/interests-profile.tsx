import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, LayoutChangeEvent, Pressable, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from "react-native-reanimated";

import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { PressableOpacity } from "@/components/ui/PressableOpacity";

import { FavoriteCard, FAVORITE_CARD_RATIO } from "@/components/profile/FavoriteCard";
import { AppText } from "@/components/ui/AppText";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";
import { navigateBack } from "@/utils/navigation";

import type { InterestItem, InterestStatus, ProfileSummary } from "@/api/profile/api/profile.type";
import { useSentInterests, useReceivedInterests } from "@/api/profile/hooks/useProfile";

const NUM_COLUMNS = 2;

type MainTab = "sent" | "received";
type StatusFilter = "all" | InterestStatus;

const MAIN_TABS: { key: MainTab; label: string }[] = [
  { key: "sent", label: "Sent" },
  { key: "received", label: "Received" },
];

const STATUS_FILTERS: { key: StatusFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "accepted", label: "Accepted" },
  { key: "rejected", label: "Rejected" },
  { key: "withdrawn", label: "Withdrawn" },
];

export default function InterestsProfileScreen() {
  const { colors, spacing, width } = useAppTheme();
  const insets = useSafeAreaInsets();

  const [mainTab, setMainTab] = useState<MainTab>("sent");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const gap = spacing.md;
  const cardWidth = (width - spacing.lg * 2 - gap) / NUM_COLUMNS;

  const statusParam = statusFilter === "all" ? undefined : statusFilter.toUpperCase();

  const sentQuery = useSentInterests(1, statusParam);
  const receivedQuery = useReceivedInterests(1, true, false, statusParam);

  const query = mainTab === "sent" ? sentQuery : receivedQuery;
  const interests = query.data?.items ?? [];

  const openProfile = useCallback((profile: ProfileSummary) => {
    selectionHaptic();
    router.push({ pathname: "/screen/profile/[id]", params: { id: profile.id } });
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: InterestItem }) => {
      const profile = mainTab === "sent" ? item.receiver : item.sender;
      return (
        <FavoriteCard
          profile={profile}
          width={cardWidth}
          onPress={openProfile}
        />
      );
    },
    [cardWidth, mainTab, openProfile],
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader
        title="Interests"
        subtitle={
          interests.length > 0
            ? `${interests.length} ${interests.length === 1 ? "interest" : "interests"}`
            : undefined
        }
        onBack={() => navigateBack(router)}
      />

      <MainTabBar activeTab={mainTab} onTabChange={setMainTab} />

      <StatusFilterBar
        activeFilter={statusFilter}
        onFilterChange={setStatusFilter}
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
      ) : query.isError && interests.length === 0 ? (
        <EmptyState
          icon="cloud-offline-outline"
          title="Couldn't load interests"
          message="Check your connection and try again."
          actionLabel="Try again"
          onAction={() => void query.refetch()}
        />
      ) : interests.length === 0 ? (
        <EmptyState
          icon="heart-outline"
          title={mainTab === "sent" ? "No sent interests" : "No received interests"}
          message={
            mainTab === "sent"
              ? "Interests you've sent will appear here."
              : "Interests you've received will appear here."
          }
          actionLabel="Discover matches"
          onAction={() => router.replace("/(tabs)/home")}
        />
      ) : (
        <FlatList
          data={interests}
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
            alignItems: "center",
            justifyContent: "center",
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

function MainTabBar({
  activeTab,
  onTabChange,
}: {
  activeTab: MainTab;
  onTabChange: (tab: MainTab) => void;
}) {
  const { colors, spacing, radii, ms } = useAppTheme();
  const boundsRef = useRef<Partial<Record<MainTab, { x: number; width: number }>>>({});
  const indicatorX = useSharedValue(0);
  const indicatorWidth = useSharedValue(0);

  const handleLayout = useCallback(
    (key: MainTab, event: LayoutChangeEvent) => {
      const next = {
        x: event.nativeEvent.layout.x,
        width: event.nativeEvent.layout.width,
      };
      boundsRef.current[key] = next;
      if (key === activeTab) {
        indicatorX.set(next.x);
        indicatorWidth.set(next.width);
      }
    },
    [activeTab, indicatorX, indicatorWidth],
  );

  useEffect(() => {
    const target = boundsRef.current[activeTab];
    if (target) {
      indicatorX.set(withTiming(target.x, { duration: 220 }));
      indicatorWidth.set(withTiming(target.width, { duration: 220 }));
    }
  }, [activeTab, indicatorX, indicatorWidth]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.get() }],
    width: indicatorWidth.get(),
    opacity: indicatorWidth.get() > 0 ? 1 : 0,
  }));

  return (
    <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }}>
      <View
        style={{
          flexDirection: "row",
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor: colors.cardBorder,
          borderRadius: radii.pill,
          padding: ms(4),
        }}
      >
        <Animated.View
          style={[
            {
              position: "absolute",
              top: ms(4),
              bottom: ms(4),
              left: 0,
              borderRadius: radii.pill,
              backgroundColor: colors.primarySoft,
              pointerEvents: "none",
            },
            indicatorStyle,
          ]}
        />
        {MAIN_TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <Pressable
              key={tab.key}
              onLayout={(event) => handleLayout(tab.key, event)}
              onPress={() => {
                if (tab.key !== activeTab) {
                  selectionHaptic();
                  onTabChange(tab.key);
                }
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              style={{
                flex: 1,
                minWidth: 0,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: spacing.xs,
                paddingVertical: spacing.sm,
                borderRadius: radii.pill,
              }}
            >
              <AppText
                variant="captionMedium"
                numberOfLines={1}
                style={{
                  color: isActive ? colors.primary : colors.textMuted,
                  fontSize: ms(12.5),
                  fontWeight: isActive ? "600" : "500",
                }}
              >
                {tab.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function StatusFilterBar({
  activeFilter,
  onFilterChange,
}: {
  activeFilter: StatusFilter;
  onFilterChange: (filter: StatusFilter) => void;
}) {
  const { colors, spacing, radii } = useAppTheme();

  return (
    <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }}>
      <FlatList
        data={STATUS_FILTERS}
        keyExtractor={(item) => item.key}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: spacing.xs }}
        renderItem={({ item }) => {
          const isActive = activeFilter === item.key;
          return (
            <Pressable
              onPress={() => {
                if (item.key !== activeFilter) {
                  selectionHaptic();
                  onFilterChange(item.key);
                }
              }}
              style={{
                paddingVertical: spacing.xs,
                paddingHorizontal: spacing.md,
                borderRadius: radii.pill,
                backgroundColor: isActive ? colors.primary : colors.card,
                borderWidth: 1,
                borderColor: isActive ? colors.primary : colors.cardBorder,
              }}
            >
              <AppText
                variant="captionMedium"
                style={{
                  color: isActive ? colors.textInverse : colors.text,
                  fontWeight: isActive ? "600" : "500",
                }}
              >
                {item.label}
              </AppText>
            </Pressable>
          );
        }}
      />
    </View>
  );
}