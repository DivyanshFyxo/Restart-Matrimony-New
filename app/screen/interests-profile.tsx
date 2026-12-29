import { router } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Pressable, RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type {
  InterestItem,
  InterestStatus,
  ProfileSummary,
} from "@/api/profile/api/profile.type";
import {
  useReceivedInterests,
  useRespondToInterest,
  useSentInterests,
} from "@/api/profile/hooks/useProfile";
import {
  PeopleHeader,
  PeopleMessage,
  PersonRow,
  PersonRowsSkeleton,
} from "@/components/people";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic, successNotificationHaptic } from "@/utils/haptic";
import { openDiscover } from "@/utils/navigation";
import { notify } from "@/utils/notify";

type Tab = "received" | "sent";
type StatusFilter = "all" | InterestStatus;

const TABS: { key: Tab; label: string }[] = [
  { key: "sent", label: "Sent" },
  { key: "received", label: "Received" },
];

const FILTERS: { key: StatusFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending", label: "Waiting" },
  { key: "accepted", label: "Accepted" },
  { key: "rejected", label: "Declined" },
  { key: "withdrawn", label: "Withdrawn" },
];

const EMPTY: Record<Tab, { title: string; message: string }> = {
  sent: {
    title: "You haven't sent an interest",
    message:
      "Send one from a profile you like. Their answer will show up here.",
  },
  received: {
    title: "No interests yet",
    message:
      "When someone would like to know you better, you can answer them here.",
  },
};

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/** "Today", "Yesterday" or "12 Dec". Empty when the API sends no date. */
function dayLabel(iso?: string): string {
  const date = iso ? new Date(iso) : null;
  if (!date || Number.isNaN(date.getTime())) return "";
  const midnight = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((midnight(new Date()) - midnight(date)) / 86_400_000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

/** Letters you sent and received, with the answer or the buttons to give one. */
export default function InterestsProfileScreen() {
  const { colors, spacing } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>("sent");
  const [filter, setFilter] = useState<StatusFilter>("all");

  const status = filter === "all" ? undefined : filter.toUpperCase();
  const sentQuery = useSentInterests(1, status);
  const receivedQuery = useReceivedInterests(1, true, false, status);
  const query = tab === "sent" ? sentQuery : receivedQuery;
  const interests = query.data?.items ?? [];

  const { mutate: respond, isPending, variables } = useRespondToInterest();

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

  const answer = (interestId: string, action: "accept" | "reject") => {
    if (isPending) return;
    respond(
      { interestId, action },
      {
        onSuccess: () => successNotificationHaptic(),
        onError: () => notify("Couldn't send your answer", "Please try again."),
      },
    );
  };

  const renderItem = ({ item }: { item: InterestItem }) => {
    // The API may send the status in capitals.
    const state = String(item.status ?? "pending").toLowerCase();
    const canAnswer = tab === "received" && state === "pending";
    const answering = isPending && variables?.interestId === item.id;

    return (
      <PersonRow
        profile={tab === "sent" ? item.receiver : item.sender}
        onPress={openProfile}
      >
        {canAnswer ? (
          <View
            style={{
              flexDirection: "row",
              gap: spacing.sm,
              marginTop: spacing.md,
            }}
          >
            <Button
              title="Accept"
              size="sm"
              shape="pill"
              fullWidth={false}
              disabled={isPending}
              loading={answering && variables?.action === "accept"}
              onPress={() => answer(item.id, "accept")}
            />
            <Button
              title="Decline"
              variant="surface"
              size="sm"
              shape="pill"
              fullWidth={false}
              disabled={isPending}
              loading={answering && variables?.action === "reject"}
              onPress={() => answer(item.id, "reject")}
            />
          </View>
        ) : (
          <StatusLine tab={tab} state={state} date={dayLabel(item.createdAt)} />
        )}
      </PersonRow>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <PeopleHeader title="Interests" />
      <UnderlineTabs active={tab} onChange={setTab} />

      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            gap: spacing.sm,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
          }}
        >
          {FILTERS.map(({ key, label }) => (
            <FilterChip
              key={key}
              label={label}
              selected={filter === key}
              onPress={() => setFilter(key)}
            />
          ))}
        </ScrollView>
      </View>

      {query.isPending ? (
        <PersonRowsSkeleton />
      ) : query.isError && interests.length === 0 ? (
        <PeopleMessage
          art="letter"
          title="Couldn't load your interests"
          message="Check your connection and try again."
          actionLabel="Try again"
          onAction={() => void query.refetch()}
        />
      ) : interests.length === 0 && filter !== "all" ? (
        <PeopleMessage
          art="letter"
          title="Nothing here"
          message="None of your interests have this status right now."
          actionLabel="Show all"
          onAction={() => setFilter("all")}
        />
      ) : interests.length === 0 ? (
        <PeopleMessage
          art="invite"
          title={EMPTY[tab].title}
          message={EMPTY[tab].message}
          actionLabel="Browse profiles"
          onAction={openDiscover}
        />
      ) : (
        <FlatList
          key={tab}
          data={interests}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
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
            paddingBottom: insets.bottom + spacing.xl,
          }}
        />
      )}
    </View>
  );
}

/** Where an interest stands, as a colored dot and a few words. */
function StatusLine({
  tab,
  state,
  date,
}: {
  tab: Tab;
  state: string;
  date: string;
}) {
  const { colors, spacing, ms } = useAppTheme();
  const [label, dot] =
    state === "accepted"
      ? ["Accepted", colors.success]
      : state === "rejected"
        ? [tab === "sent" ? "Declined" : "You declined", colors.textMuted]
        : state === "withdrawn"
          ? ["Withdrawn", colors.textMuted]
          : ["Waiting for a reply", "#F5A524"];

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: ms(7),
        marginTop: spacing.sm,
      }}
    >
      <View
        style={{
          width: ms(7),
          height: ms(7),
          borderRadius: ms(4),
          backgroundColor: dot,
        }}
      />
      <AppText variant="captionMedium" numberOfLines={1} style={{ flex: 1 }}>
        {label}
        {date ? (
          <AppText variant="caption" color="textMuted">
            {`  ${date}`}
          </AppText>
        ) : null}
      </AppText>
    </View>
  );
}

function UnderlineTabs({
  active,
  onChange,
}: {
  active: Tab;
  onChange: (tab: Tab) => void;
}) {
  const { colors, spacing, ms } = useAppTheme();

  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: "row",
        paddingHorizontal: spacing.lg,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
      }}
    >
      {TABS.map(({ key, label }) => {
        const selected = key === active;
        return (
          <Pressable
            key={key}
            onPress={() => {
              if (selected) return;
              selectionHaptic();
              onChange(key);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            style={{
              flex: 1,
              height: ms(46),
              alignItems: "center",
              justifyContent: "center",
              marginBottom: -1,
              borderBottomWidth: 2.5,
              borderBottomColor: selected ? colors.primary : "transparent",
            }}
          >
            <AppText
              variant="bodyMedium"
              color={selected ? "text" : "textMuted"}
            >
              {label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

function FilterChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors, spacing, radii, ms } = useAppTheme();

  return (
    <Pressable
      onPress={() => {
        if (selected) return;
        selectionHaptic();
        onPress();
      }}
      hitSlop={{ top: 6, bottom: 6 }}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={{
        height: ms(34),
        justifyContent: "center",
        paddingHorizontal: spacing.lg,
        borderRadius: radii.pill,
        borderWidth: 1,
        borderColor: selected ? colors.text : colors.border,
        backgroundColor: selected ? colors.text : "transparent",
      }}
    >
      <AppText
        variant="captionMedium"
        style={{ color: selected ? colors.background : colors.text }}
      >
        {label}
      </AppText>
    </Pressable>
  );
}
