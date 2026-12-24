import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { RefreshControl, SectionList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  MessageListItem,
  MessagesHeader,
  MessagesSectionHeader,
  MessagesTabs,
} from "@/components/messages";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useChatUnreadCount, useConversations, useSearchChatProfiles } from "@/api/chat/hooks/useChat";
import { useConversationPresence } from "@/api/chat/hooks/usePresence";
import {
  getDayLabel,
  type MessageItem,
  type MessageTabType,
} from "@/components/messages/message.types";
import { matchesQuery } from "@/utils/search";
import { useAppTheme } from "@/theme/useAppTheme";
import { placeName } from "@/utils/place";
import { useChatStore } from "@/api/chat/store/chat.store";
import { useAuthStore } from "@/store/authStore";

type ConversationSection = { title: string; data: MessageItem[] };

export default function MessagesScreen() {
  const { colors, spacing, isTablet } = useAppTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<MessageTabType>("all");
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLowerCase();
  const conversationsQuery = useConversations({
    page: 1,
    limit: 20,
    unreadOnly: false,
  }, false);
  const unreadQuery = useChatUnreadCount(false);
  const searchProfilesQuery = useSearchChatProfiles(normalizedQuery, {
    page: 1,
    limit: 20,
  });
  const refetchConversations = conversationsQuery.refetch;
  const refetchUnreadCount = unreadQuery.refetch;
  // Spinner only for an explicit pull-to-refresh — tab switches and focus
  // refetches update silently from cache, like WhatsApp/Instagram.
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetchConversations();
    } finally {
      setRefreshing(false);
    }
  }, [refetchConversations]);
  const storedConversations = useChatStore((state) => state.conversations);
  const currentUserId = useAuthStore((state) => state.user?.id);

  useFocusEffect(
    useCallback(() => {
      void refetchConversations();
      void refetchUnreadCount();
    }, [refetchConversations, refetchUnreadCount]),
  );

  const conversations = useMemo<MessageItem[]>(() => {
    const response = conversationsQuery.data;
    const rows =
      response && Array.isArray(response.items)
        ? response.items
        : storedConversations;
    return rows.flatMap((row) => {
      if (!row || typeof row !== "object") return [];
      const value = row as Record<string, unknown>;
      const participants = Array.isArray(value.participants) ? value.participants : [];
      const otherParticipant = participants
        .map((participant) => participant && typeof participant === "object" ? participant as Record<string, unknown> : {})
        .find((participant) => String(participant.userId ?? participant.id ?? (participant.user as Record<string, unknown> | undefined)?.id ?? "") !== String(currentUserId ?? ""));
      const user = (value.otherUser ?? value.recipient ?? value.profile ?? otherParticipant?.user ?? otherParticipant?.profile ?? otherParticipant ?? value.user ?? {}) as Record<string, unknown>;
      const conversationId = String(value.conversationId ?? value.id ?? value._id ?? "");
      const last = (value.lastMessage && typeof value.lastMessage === "object"
        ? value.lastMessage
        : {}) as Record<string, unknown>;
      const id = String(
        value.otherUserId ??
          value.recipientId ??
          user.userId ??
          user.id ??
          user._id ??
          value.userId ??
          "",
      );
      if (!id || !conversationId) return [];
      const firstName =
        typeof user.firstName === "string" ? user.firstName : "";
      const lastName = typeof user.lastName === "string" ? user.lastName : "";
      const name =
        [firstName, lastName].filter(Boolean).join(" ") ||
        (typeof user.name === "string" ? user.name : "Member");
      const rawDate = String(last.createdAt ?? value.updatedAt ?? "");
      const date = new Date(rawDate);
      const day = Number.isNaN(date.getTime())
        ? "Earlier"
        : date.toDateString() === new Date().toDateString()
          ? "Today"
          : date.toLocaleDateString(undefined, { weekday: "short" });
      const time = Number.isNaN(date.getTime())
        ? ""
        : date.toLocaleTimeString(undefined, {
            hour: "numeric",
            minute: "2-digit",
          });
      return [
        {
          id,
          conversationId,
          name,
          lastMessage:
            typeof value.lastMessage === "string"
              ? value.lastMessage
              : typeof last.text === "string"
              ? last.text
              : typeof last.message === "string"
                ? last.message
                : typeof last.content === "string"
                  ? last.content
                  : "",
          timestamp: time ? `${day} · ${time}` : day,
          unreadCount:
            typeof value.unreadCount === "number" ? value.unreadCount : 0,
          isOnline: user.isOnline === true,
          ...(typeof (user.profilePhoto ?? user.displayPicture) === "string"
            ? { avatarUri: String(user.profilePhoto ?? user.displayPicture) }
            : {}),
        },
      ];
    });
  }, [conversationsQuery.data, currentUserId, storedConversations]);

  const conversationUserIds = useMemo(
    () => conversations.map((item) => item.id),
    [conversations],
  );
  const presenceByUser = useConversationPresence(conversationUserIds);
  const conversationsWithPresence = useMemo(
    () =>
      conversations.map((item) => ({
        ...item,
        isOnline: presenceByUser[item.id]?.isOnline ?? item.isOnline,
      })),
    [conversations, presenceByUser],
  );

  const profileSearchResults = useMemo<MessageItem[]>(() => {
    if (!normalizedQuery) return [];
    const data = searchProfilesQuery.data;
    const items =
      data && Array.isArray(data.items) ? data.items : [];
    return items.flatMap((profile) => {
      if (!profile || typeof profile !== "object") return [];
      const p = profile as Record<string, unknown>;
      const id = String(
        p.userId ?? p.id ?? p.conversationId ?? "",
      );
      const name =
        typeof p.name === "string"
          ? p.name
          : [typeof p.firstName === "string" ? p.firstName : "", typeof p.lastName === "string" ? p.lastName : ""].filter(Boolean).join(" ") || "Member";
      if (!id || !name) return [];
      const lastObj =
        p.lastMessage && typeof p.lastMessage === "object"
          ? (p.lastMessage as Record<string, unknown>)
          : undefined;
      const lastText =
        typeof p.lastMessage === "string"
          ? p.lastMessage
          : typeof lastObj?.text === "string"
            ? lastObj.text
            : typeof lastObj?.message === "string"
              ? lastObj.message
              : typeof lastObj?.content === "string"
                ? lastObj.content
                : "";
      const subtitle = [
        typeof p.occupation === "string" ? p.occupation : "",
        placeName(p.city) ?? "",
      ]
        .filter(Boolean)
        .join(" · ");
      const avatar =
        typeof p.profilePhoto === "string" && p.profilePhoto
          ? p.profilePhoto
          : typeof p.displayPicture === "string" && p.displayPicture
            ? p.displayPicture
            : undefined;
      return [
        {
          id,
          conversationId:
            typeof p.conversationId === "string" ? p.conversationId : "",
          name,
          lastMessage: lastText || subtitle || "Say hello to start chatting",
          timestamp: "",
          unreadCount:
            typeof p.unreadCount === "number" ? p.unreadCount : 0,
          isOnline: p.isOnline === true,
          ...(avatar ? { avatarUri: avatar } : {}),
        },
      ];
    });
  }, [normalizedQuery, searchProfilesQuery.data]);

  const filteredMessages = useMemo(
    () => {
      const conversationMatches = conversationsWithPresence.filter((item) =>
        matchesQuery(
          item as unknown as Record<string, unknown>,
          normalizedQuery,
        ),
      );
      if (!normalizedQuery) return conversationMatches;
      // Search also returns people already in the conversation list
      // (the API's "messaged" group) — drop those duplicates, the
      // conversation row (with its real conversationId) wins.
      const existingIds = new Set(conversationMatches.map((item) => item.id));
      return [
        ...conversationMatches,
        ...profileSearchResults.filter((item) => !existingIds.has(item.id)),
      ];
    },
    [conversationsWithPresence, normalizedQuery, profileSearchResults],
  );
  const filteredCalls = useMemo(() => [] as MessageItem[], []);

  const unreadCount = useMemo(
    () =>
      typeof unreadQuery.data?.count === "number"
        ? unreadQuery.data.count
        : filteredMessages.reduce((sum, item) => sum + item.unreadCount, 0),
    [filteredMessages, unreadQuery.data],
  );
  const missedCallsCount = useMemo(
    () => filteredCalls.filter((item) => item.callType === "missed").length,
    [filteredCalls],
  );

  const isSearching = normalizedQuery.length > 0;

  const sections = useMemo<ConversationSection[]>(() => {
    const source =
      activeTab === "calls"
        ? filteredCalls
        : activeTab === "unread"
          ? filteredMessages.filter((item) => item.unreadCount > 0)
          : filteredMessages;

    const grouped = new Map<string, MessageItem[]>();
    for (const item of source) {
      const title =
        isSearching && !item.conversationId && !item.timestamp
          ? "People"
          : getDayLabel(item.timestamp);
      const group = grouped.get(title);
      if (group) group.push(item);
      else grouped.set(title, [item]);
    }
    return Array.from(grouped, ([title, data]) => ({ title, data }));
  }, [activeTab, filteredCalls, filteredMessages, isSearching]);

  const openChat = (item: MessageItem) => {
    if (!item.id) return;
    router.push({
      pathname: "/chat/[id]",
      params: {
        id: item.id,
        ...(item.conversationId ? { conversationId: item.conversationId } : {}),
        ...(item.name ? { name: item.name } : {}),
        ...(item.avatarUri ? { avatarUri: item.avatarUri } : {}),
      },
    });
  };

  const refreshControl = (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={() => void onRefresh()}
      tintColor={colors.primary}
      colors={[colors.primary]}
    />
  );

  const emptyState = isSearching ? (
    <EmptyState
      icon="search-outline"
      title="No matches found"
      message={`Nothing matches “${query.trim()}”. Try another name or message.`}
      actionLabel="Clear search"
      onAction={() => setQuery("")}
    />
  ) : activeTab === "unread" ? (
    <EmptyState
      icon="mail-unread-outline"
      title="All caught up"
      message="You don't have any unread messages right now."
    />
  ) : activeTab === "calls" ? (
    <EmptyState
      icon="call-outline"
      title="No calls yet"
      message="Calls with your matches will appear here."
    />
  ) : (
    <EmptyState
      icon="chatbubbles-outline"
      title="No conversations yet"
      message="When you connect with someone, your chats will show up here. Start by exploring matches."
      actionLabel="Find matches"
      onAction={() => router.push("/matches")}
    />
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Constrain the list on tablets / large web viewports. */}
      <View
        style={{
          flex: 1,
          minHeight: 0,
          width: "100%",
          maxWidth: isTablet ? 720 : undefined,
          alignSelf: "center",
        }}
      >
        <MessagesHeader
          query={query}
          onQueryChange={setQuery}
          unreadCount={unreadCount}
        />
        <MessagesTabs
          activeTab={activeTab}
          onTabChange={setActiveTab}
          unreadCount={unreadCount}
          missedCallsCount={missedCallsCount}
        />
        <SectionList
          style={{ flex: 1, minHeight: 0 }}
          sections={sections}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => (
            <MessageListItem
              item={item}
              index={index}
              onPress={() => openChat(item)}
            />
          )}
          renderSectionHeader={({ section }) => (
            <MessagesSectionHeader title={section.title} />
          )}
          stickySectionHeadersEnabled
          refreshControl={refreshControl}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={{
            flexGrow: sections.length > 0 ? 0 : 1,
            paddingTop: spacing.xs,
            paddingBottom: insets.bottom + spacing.xxl,
          }}
          ListEmptyComponent={
            conversationsQuery.isError ? (
              <View
                style={{
                  flex: 1,
                  minHeight: 420,
                  justifyContent: "center",
                  alignItems: "center",
                  paddingHorizontal: spacing.lg,
                }}
              >
                <EmptyState
                  icon="cloud-offline-outline"
                  title="Could not load conversations"
                  message="Check your connection and try again."
                  actionLabel="Try again"
                  onAction={() => void conversationsQuery.refetch()}
                />
              </View>
            ) : conversationsQuery.isPending ? (
              <View
                style={{
                  width: "100%",
                  paddingHorizontal: spacing.lg,
                  paddingTop: spacing.sm,
                }}
              >
                {Array.from({ length: 8 }, (_, index) => (
                  <View
                    key={index}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: spacing.md,
                      paddingVertical: spacing.md,
                    }}
                  >
                    <Skeleton width={56} height={56} radius={28} />
                    <View style={{ flex: 1, gap: spacing.sm }}>
                      <Skeleton
                        width={`${40 + (index % 3) * 12}%`}
                        height={14}
                      />
                      <Skeleton
                        width={`${58 + (index % 2) * 18}%`}
                        height={12}
                      />
                    </View>
                    <View style={{ alignItems: "flex-end", gap: spacing.sm }}>
                      <Skeleton width={34} height={10} radius={6} />
                      {index % 3 === 0 ? (
                        <Skeleton width={18} height={18} radius={9} />
                      ) : null}
                    </View>
                  </View>
                ))}
              </View>
            ) : (
              <View
                style={{
                  flex: 1,
                  minHeight: 420,
                  justifyContent: "center",
                  alignItems: "center",
                  paddingHorizontal: spacing.lg,
                }}
              >
                {emptyState}
              </View>
            )
          }
        />
      </View>
    </View>
  );
}
