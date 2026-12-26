import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { PhotoViewer } from "@/components/ui/PhotoViewer";
import { useQuery } from "@tanstack/react-query";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  type DimensionValue,
  FlatList,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  TextInput,
  View,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  FadeIn,
  FadeInUp,
  FadeOut,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { getAvatarPalette, getInitials } from "@/components/messages";
import { AppText } from "@/components/ui/AppText";
import { GlassSurface } from "@/components/ui/GlassSurface";
import { PressableOpacity } from "@/components/ui/PressableOpacity";
import { IconButton } from "@/components/ui/IconButton";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useChatMessages, useConversations } from "@/api/chat/hooks/useChat";
import { useReadReceipts } from "@/api/chat/hooks/useReadReceipts";
import { useSendMessage } from "@/api/chat/hooks/useSendMessage";
import { useSocketMessages } from "@/api/chat/hooks/useSocketMessages";
import { useTyping } from "@/api/chat/hooks/useTyping";
import { usePresence } from "@/api/chat/hooks/usePresence";
import { useSocketStatus } from "@/api/chat/hooks/useSocketStatus";
import { profileFeatureApi } from "@/api/profile/api/profile.api";
import type {
  ChatMessage,
  MessageItem,
} from "@/components/messages/message.types";
import { fonts } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { getDisplayName } from "@/utils/format";
import { navigateBack } from "@/utils/navigation";
import { lightImpactHaptic, selectionHaptic } from "@/utils/haptic";
import { useAuthStore } from "@/store/authStore";
import { useProfileStore } from "@/api/profile/store/profile.store";
import { notify } from "@/utils/notify";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const SCROLL_BUTTON_THRESHOLD = 280;
const MAX_MESSAGE_LENGTH = 2000;
/** Ids given by useSendMessage until the server confirms the message. */
const OPTIMISTIC_ID_PREFIX = "local-";
const HEADER_PILL_HEIGHT = 52;
const COMPOSER_HEIGHT = 50;
const SEND_BUTTON_SIZE = 38;

type ChatRow = ChatMessage & {
  showDay: boolean;
  groupedWithPrev: boolean;
  groupedWithNext: boolean;
};

const isSameDay = (left: Date, right: Date) =>
  left.toDateString() === right.toDateString();

function formatDayLabel(date: Date): string {
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (isSameDay(date, today)) return "Today";
  if (isSameDay(date, yesterday)) return "Yesterday";
  return date.toLocaleDateString(undefined, {
    month: "long",
    day: "numeric",
    year: date.getFullYear() === today.getFullYear() ? undefined : "numeric",
  });
}

function extractRows(response: unknown): unknown[] {
  if (Array.isArray(response)) return response;
  if (response && typeof response === "object" && "items" in response) {
    const items = (response as { items?: unknown }).items;
    if (Array.isArray(items)) return items;
  }
  return [];
}

function parseMessages(
  response: unknown,
  chatId: string,
  userId?: string | number,
): ChatMessage[] {
  const seenIds = new Set<string>();
  return extractRows(response).flatMap((row, index) => {
    if (!row || typeof row !== "object") return [];
    const item = row as Record<string, unknown>;
    const sender =
      item.fromUserId ??
      item.senderId ??
      item.userId ??
      (item.sender as Record<string, unknown> | undefined)?.userId ??
      (item.sender as Record<string, unknown> | undefined)?.id;
    const text = item.message ?? item.text ?? item.content;
    if (typeof text !== "string") return [];
    const date = new Date(String(item.createdAt ?? item.sentAt ?? ""));
    const validDate = !Number.isNaN(date.getTime());
    const id = String(
      item.id ?? item.messageId ?? item._id ?? `${chatId}-${index}`,
    );
    if (seenIds.has(id)) return [];
    seenIds.add(id);
    return [
      {
        id,
        text,
        time: validDate
          ? date.toLocaleTimeString(undefined, {
              hour: "numeric",
              minute: "2-digit",
            })
          : "",
        dayLabel: validDate ? formatDayLabel(date) : "Earlier",
        from:
          userId != null &&
          String(userId).length > 0 &&
          sender != null &&
          String(sender) === String(userId)
            ? "me"
            : "them",
        isRead: item.isRead === true || typeof item.readAt === "string",
      },
    ];
  });
}

/**
 * Adds grouping info for the inverted list. Messages stay in newest-first
 * order (as returned by the API) because the inverted list renders index 0 at
 * the bottom. Keeping that order makes the thread read oldest → newest from
 * top to bottom.
 */
function buildRows(messages: ChatMessage[]): ChatRow[] {
  return messages.map<ChatRow>((message, index) => {
    // The next index is older and renders above; the previous is newer and
    // renders below.
    const above = messages[index + 1];
    const below = messages[index - 1];
    const startsDay = !above || above.dayLabel !== message.dayLabel;

    return {
      ...message,
      // The day chip sits above the topmost bubble of that day.
      showDay: startsDay,
      groupedWithPrev:
        Boolean(above) && !startsDay && above!.from === message.from,
      groupedWithNext:
        Boolean(below) &&
        below!.dayLabel === message.dayLabel &&
        below!.from === message.from,
    };
  });
}

/* -------------------------------------------------------------------------- */
/* Small components                                                           */
/* -------------------------------------------------------------------------- */

const TypingDot = memo(function TypingDot({
  delay,
  color,
}: {
  delay: number;
  color: string;
}) {
  const opacity = useSharedValue(0.3);

  useEffect(() => {
    opacity.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 380 }),
          withTiming(0.3, { duration: 380 }),
        ),
        -1,
        false,
      ),
    );
  }, [delay, opacity]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View
      style={[
        { width: 7, height: 7, borderRadius: 4, backgroundColor: color },
        style,
      ]}
    />
  );
});

const TypingBubble = memo(function TypingBubble() {
  const { colors, spacing, radii, ms } = useAppTheme();
  return (
    <Animated.View
      entering={FadeIn.duration(180)}
      exiting={FadeOut.duration(120)}
      style={{
        flexDirection: "row",
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.xs,
      }}
    >
      <View
        accessibilityLabel="Typing"
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: ms(4),
          paddingHorizontal: spacing.md,
          paddingVertical: ms(13),
          borderRadius: radii.lg,
          borderBottomLeftRadius: ms(4),
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor: colors.cardBorder,
        }}
      >
        <TypingDot delay={0} color={colors.textMuted} />
        <TypingDot delay={150} color={colors.textMuted} />
        <TypingDot delay={300} color={colors.textMuted} />
      </View>
    </Animated.View>
  );
});

const Avatar = memo(function Avatar({
  name,
  uri,
  isOnline,
  size: sizeValue = 40,
}: {
  name: string;
  uri?: string;
  isOnline: boolean;
  size?: number;
}) {
  const { colors, ms, isDark } = useAppTheme();
  const palette = getAvatarPalette(name, isDark);
  const size = ms(sizeValue);

  return (
    <View style={{ width: size, height: size }}>
      {uri ? (
        <Image
          source={{ uri }}
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: palette.bg,
          }}
        />
      ) : (
        <View
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: palette.bg,
            borderWidth: 1,
            borderColor: palette.fg + "55",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <AppText
            style={{ color: palette.fg, fontSize: ms(13), fontWeight: "600" }}
          >
            {getInitials(name)}
          </AppText>
        </View>
      )}
      {isOnline ? (
        <View
          style={{
            position: "absolute",
            right: -1,
            bottom: -1,
            width: ms(11),
            height: ms(11),
            borderRadius: ms(6),
            backgroundColor: colors.success,
            borderWidth: 2,
            borderColor: colors.background,
          }}
        />
      ) : null}
    </View>
  );
});

/** Placeholder bubbles, oldest first: [mine, width, height]. */
const SKELETON_BUBBLES: [boolean, DimensionValue, number][] = [
  [false, "46%", 46],
  [false, "62%", 62],
  [true, "38%", 46],
  [false, "54%", 46],
  [true, "58%", 62],
  [true, "32%", 46],
];

const ThreadSkeleton = memo(function ThreadSkeleton() {
  const { spacing, radii, ms } = useAppTheme();
  return (
    <View
      accessible
      accessibilityLabel="Loading messages"
      style={{
        gap: spacing.sm,
        paddingHorizontal: spacing.lg,
        paddingBottom: spacing.sm,
      }}
    >
      {SKELETON_BUBBLES.map(([mine, width, height], index) => (
        <Skeleton
          key={index}
          width={width}
          height={ms(height)}
          radius={radii.lg}
          style={
            mine
              ? { alignSelf: "flex-end", borderBottomRightRadius: ms(4) }
              : { marginLeft: ms(33), borderBottomLeftRadius: ms(4) }
          }
        />
      ))}
    </View>
  );
});

const MessageBubble = memo(function MessageBubble({
  item,
  animate,
  contactName,
  contactAvatar,
}: {
  item: ChatRow;
  animate: boolean;
  contactName: string;
  contactAvatar?: string;
}) {
  const { colors, spacing, radii, ms } = useAppTheme();
  const mine = item.from === "me";
  const joinedTop = item.groupedWithPrev;
  const joinedBottom = item.groupedWithNext;
  const tight = ms(5);

  return (
    <View>
      {item.showDay ? (
        <View style={{ alignItems: "center", paddingVertical: spacing.md }}>
          <View
            style={{
              paddingHorizontal: spacing.md,
              paddingVertical: ms(4),
              borderRadius: radii.lg,
              backgroundColor: colors.card,
            }}
          >
            <AppText
              variant="caption"
              color="textMuted"
              style={{ fontSize: ms(10), fontWeight: "600" }}
            >
              {item.dayLabel ?? "Earlier"}
            </AppText>
          </View>
        </View>
      ) : null}

      <Animated.View
        entering={animate ? FadeInUp.duration(220) : undefined}
        style={{
          flexDirection: "row",
          justifyContent: mine ? "flex-end" : "flex-start",
          alignItems: "flex-end",
          paddingHorizontal: spacing.lg,
          paddingTop: joinedTop ? ms(2) : spacing.xs + 2,
          paddingBottom: joinedBottom ? ms(2) : spacing.xs,
        }}
      >
        {!mine ? (
          <View
            style={{
              width: ms(27),
              marginRight: ms(6),
              alignItems: "center",
            }}
          >
            {!joinedBottom ? (
              <Avatar
                name={contactName}
                uri={contactAvatar}
                isOnline={false}
                size={25}
              />
            ) : null}
          </View>
        ) : null}
        <View
          style={{
            maxWidth: "80%",
            borderRadius: radii.lg,
            // Connected corners for grouped messages, small "tail" on the last one
            ...(mine
              ? {
                  borderTopRightRadius: joinedTop ? tight : radii.lg,
                  borderBottomRightRadius: joinedBottom ? tight : ms(4),
                }
              : {
                  borderTopLeftRadius: joinedTop ? tight : radii.lg,
                  borderBottomLeftRadius: joinedBottom ? tight : ms(4),
                }),
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
            backgroundColor: mine ? colors.primary : colors.card,
            borderWidth: mine ? 0 : 1,
            borderColor: colors.cardBorder,
            shadowColor: colors.shadow,
            shadowOpacity: mine ? 0.14 : 0.06,
            shadowOffset: { width: 0, height: 3 },
            shadowRadius: ms(6),
          }}
        >
          <AppText
            style={{
              color: mine ? colors.textInverse : colors.text,
              fontSize: ms(13),
              lineHeight: ms(19),
            }}
          >
            {item.text}
          </AppText>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              alignSelf: "flex-end",
              gap: ms(3),
              marginTop: ms(3),
            }}
          >
            <AppText
              variant="caption"
              style={{
                fontSize: ms(10),
                color: mine ? "rgba(255,255,255,0.82)" : colors.textMuted,
              }}
            >
              {item.time}
            </AppText>
            {mine ? (
              <Ionicons
                name={item.isRead ? "checkmark-done" : "checkmark"}
                size={ms(13)}
                color={
                  item.isRead ? colors.textInverse : "rgba(255,255,255,0.7)"
                }
                accessibilityLabel={item.isRead ? "Read" : "Sent"}
              />
            ) : null}
          </View>
        </View>
      </Animated.View>
    </View>
  );
});

/* -------------------------------------------------------------------------- */
/* Screen                                                                     */
/* -------------------------------------------------------------------------- */

export default function ChatScreen() {
  const params = useLocalSearchParams<{
    id: string;
    conversationId?: string | string[];
    name?: string | string[];
    avatarUri?: string | string[];
  }>();
  const profileId = Array.isArray(params.id) ? params.id[0] : params.id;
  const fallbackName = Array.isArray(params.name)
    ? (params.name[0] ?? "")
    : (params.name ?? "");
  const fallbackAvatar = Array.isArray(params.avatarUri)
    ? (params.avatarUri[0] ?? "")
    : (params.avatarUri ?? "");
  const [createdConversationId, setCreatedConversationId] = useState("");
  const routeConversationId = Array.isArray(params.conversationId)
    ? (params.conversationId[0] ?? "")
    : (params.conversationId ?? "");
  const needsConversationLookup =
    !routeConversationId || routeConversationId === profileId;
  const conversationsQuery = useConversations(
    { page: 1, limit: 20, unreadOnly: false },
    needsConversationLookup,
  );
  const existingConversation = conversationsQuery.data?.items.find((item) => {
    const partnerId =
      item.user?.userId ??
      item.user?.id ??
      item.otherUser?.userId ??
      item.otherUser?.id ??
      item.profile?.userId ??
      item.profile?.id ??
      item.otherUserId ??
      item.userId;
    return String(partnerId ?? "") === String(profileId ?? "");
  });
  const conversationId =
    (routeConversationId && routeConversationId !== profileId
      ? routeConversationId
      : "") ||
    createdConversationId ||
    String(
      existingConversation?.conversationId ?? existingConversation?.id ?? "",
    );
  const localConversationId = conversationId || profileId;
  const { colors, spacing, radii, ms, isTablet } = useAppTheme();
  const insets = useSafeAreaInsets();
  const authUserId = useAuthStore((state) => state.user?.id);
  const profileUserId = useProfileStore((state) => state.profile?.id);
  const userId =
    authUserId && authUserId !== "undefined" ? authUserId : profileUserId;

  const profileQuery = useQuery({
    queryKey: ["profile", "by-id", profileId],
    queryFn: () => profileFeatureApi.getProfileById(profileId),
    enabled: Boolean(profileId),
  });
  const historyQuery = useChatMessages(
    conversationId,
    { page: 1, limit: 50 },
    profileId,
  );
  useSocketMessages(conversationId);
  useReadReceipts(conversationId, profileId);
  const sendMessage = useSendMessage(localConversationId, profileId);
  const typing = useTyping(localConversationId, profileId);
  const presence = usePresence(profileId);
  const socketConnected = useSocketStatus();
  const startTyping = typing.startTyping;
  const stopTyping = typing.stopTyping;

  const [draft, setDraft] = useState("");
  const [avatarOpen, setAvatarOpen] = useState(false);
  // Shared value, not state: a re-render while the keyboard opens makes it stutter.
  const inputFocus = useSharedValue(0);
  const [showScrollDown, setShowScrollDown] = useState(false);
  const listRef = useRef<FlatList<ChatRow>>(null);
  const seenIdsRef = useRef<Set<string> | null>(null);
  const sendLockRef = useRef(false);

  const contact = useMemo<MessageItem | undefined>(() => {
    const profile = profileQuery.data;
    if (!profile) {
      if (!fallbackName) return undefined;
      return {
        id: profileId,
        name: fallbackName,
        lastMessage: "",
        timestamp: "",
        unreadCount: 0,
        isOnline: presence?.isOnline ?? false,
        ...(fallbackAvatar ? { avatarUri: fallbackAvatar } : {}),
      };
    }
    const avatar = profile.profilePhoto || fallbackAvatar;
    return {
      id: profileId,
      name: getDisplayName(profile),
      lastMessage: "",
      timestamp: "",
      unreadCount: 0,
      isOnline: presence?.isOnline ?? false,
      ...(avatar ? { avatarUri: avatar } : {}),
    };
  }, [profileId, presence?.isOnline, profileQuery.data, fallbackName, fallbackAvatar]);

  const rows = useMemo(
    () => buildRows(parseMessages(historyQuery.data, conversationId, userId)),
    [historyQuery.data, conversationId, userId],
  );

  // Remember which messages came with the first load, so only NEW messages animate in.
  useEffect(() => {
    if (seenIdsRef.current === null && historyQuery.isSuccess) {
      seenIdsRef.current = new Set(rows.map((row) => row.id));
    }
  }, [historyQuery.isSuccess, rows]);

  // Sending always jumps to the new message, even from far up in the thread.
  const newestId = rows[0]?.id;
  useEffect(() => {
    if (!newestId?.startsWith(OPTIMISTIC_ID_PREFIX)) return;
    const frame = requestAnimationFrame(() =>
      listRef.current?.scrollToOffset({ offset: 0, animated: true }),
    );
    return () => cancelAnimationFrame(frame);
  }, [newestId]);

  const goBack = useCallback(() => {
    selectionHaptic();
    navigateBack(router);
  }, []);

  const send = useCallback(() => {
    const text = draft.trim();
    if (!text || sendLockRef.current || sendMessage.isPending) return;
    sendLockRef.current = true;
    lightImpactHaptic();
    // Clear right away so the input feels instant, and restore the text if sending fails.
    setDraft("");
    stopTyping();
    sendMessage.mutate(text, {
      onError: (error) => {
        setDraft((current) => (current ? current : text));
        notify(
          "Could not send message",
          error.message || "Check your connection and try again.",
        );
      },
      onSuccess: (message) => {
        if (message.conversationId)
          setCreatedConversationId(String(message.conversationId));
      },
      onSettled: () => {
        sendLockRef.current = false;
      },
    });
  }, [draft, sendMessage, stopTyping]);

  const updateDraft = useCallback(
    (value: string) => {
      setDraft(value);
      if (value.trim()) startTyping();
      else stopTyping();
    },
    [startTyping, stopTyping],
  );

  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const away = event.nativeEvent.contentOffset.y > SCROLL_BUTTON_THRESHOLD;
      setShowScrollDown((current) => (current === away ? current : away));
    },
    [],
  );

  const scrollToLatest = useCallback(() => {
    selectionHaptic();
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: ChatRow }) => (
      <MessageBubble
        item={item}
        contactName={contact?.name ?? "Member"}
        contactAvatar={contact?.avatarUri}
        animate={
          seenIdsRef.current !== null && !seenIdsRef.current.has(item.id)
        }
      />
    ),
    [contact?.avatarUri, contact?.name],
  );

  const keyExtractor = useCallback((item: ChatRow) => item.id, []);

  const composerBorderStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(
      inputFocus.value,
      [0, 1],
      [colors.cardBorder, colors.primary],
    ),
  }));

  const canSend = draft.trim().length > 0 && !sendMessage.isPending;

  const composerBottom = Math.max(insets.bottom, spacing.md);
  const headerHeight = insets.top + spacing.xs + ms(HEADER_PILL_HEIGHT);

  /* ----------------------------- Loading state ----------------------------- */

  // The chat list passes the name, so usually the real header shows right away
  // and only the messages load. This is for chats opened without a name.
  if (profileQuery.isPending && !contact) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.surface }}>
        <View
          style={{
            flex: 1,
            width: "100%",
            maxWidth: isTablet ? 720 : undefined,
            alignSelf: "center",
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: spacing.sm,
              paddingTop: insets.top + spacing.xs,
              paddingHorizontal: spacing.md,
            }}
          >
            <IconButton
              icon="chevron-back"
              accessibilityLabel="Go back"
              onPress={goBack}
            />
            <View
              style={{
                flex: 1,
                height: ms(HEADER_PILL_HEIGHT),
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.sm,
                paddingLeft: ms(6),
                paddingRight: spacing.md,
              }}
            >
              <GlassSurface radius={ms(HEADER_PILL_HEIGHT / 2)} />
              <Skeleton width={ms(40)} height={ms(40)} radius={ms(20)} />
              <View style={{ flex: 1, gap: ms(7) }}>
                <Skeleton width="55%" height={ms(12)} radius={ms(6)} />
                <Skeleton width="28%" height={ms(9)} radius={ms(5)} />
              </View>
            </View>
          </View>

          <View style={{ flex: 1, justifyContent: "flex-end" }}>
            <ThreadSkeleton />
          </View>

          <View
            style={{
              height: ms(COMPOSER_HEIGHT),
              marginTop: spacing.xs,
              marginHorizontal: spacing.md,
              marginBottom: composerBottom,
              borderRadius: ms(COMPOSER_HEIGHT / 2),
              backgroundColor: colors.card,
              borderWidth: 1,
              borderColor: colors.cardBorder,
            }}
          />
        </View>
      </View>
    );
  }

  /* ------------------------------ Not found state ------------------------------ */

  if (!contact) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          backgroundColor: colors.background,
        }}
      >
        <EmptyState
          icon="chatbubbles-outline"
          title="Conversation not found"
          message={
            profileQuery.isError
              ? "Could not load this profile."
              : "This chat is no longer available."
          }
          actionLabel="Back to messages"
          onAction={goBack}
        />
      </View>
    );
  }

  /* ---------------------------- Thread placeholders ---------------------------- */

  // An inverted list also flips its empty component, so flip it back.
  const flipBack =
    Platform.OS === "android"
      ? undefined
      : ({ transform: [{ scaleY: -1 }] } as const);
  const isHistoryLoading =
    historyQuery.isPending ||
    (!conversationId && conversationsQuery.isPending);

  const emptyContent = historyQuery.isError ? (
    <View style={flipBack}>
      <EmptyState
        icon="cloud-offline-outline"
        title="Could not load messages"
        message="Check your connection and try again."
        actionLabel="Try again"
        onAction={() => void historyQuery.refetch()}
      />
    </View>
  ) : isHistoryLoading ? (
    <View style={flipBack}>
      <ThreadSkeleton />
    </View>
  ) : (
    <View style={flipBack}>
      <EmptyState
        icon="chatbubbles-outline"
        title={`Start a conversation with ${contact.name.split(" ")[0]}`}
        message="A thoughtful hello is a great start. Visit their profile for something personal to ask about."
        actionLabel="View profile"
        onAction={() =>
          router.push({
            pathname: "/screen/profile/[id]",
            params: { id: profileId },
          })
        }
      />
    </View>
  );

  /* --------------------------------- Screen --------------------------------- */

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View
        style={{
          flex: 1,
          width: "100%",
          maxWidth: isTablet ? 720 : undefined,
          alignSelf: "center",
        }}
      >
        <KeyboardAvoidingView
          behavior="translate-with-padding"
          // The keyboard covers the space below the input, leaving a small gap.
          keyboardVerticalOffset={spacing.sm - composerBottom}
          style={{ flex: 1 }}
        >
          {/* Thread: inverted, so the newest message stays at the bottom without manual scrolling */}
          <View style={{ flex: 1 }}>
            <FlatList<ChatRow>
              ref={listRef}
              inverted
              data={rows}
              keyExtractor={keyExtractor}
              renderItem={renderItem}
              onScroll={onScroll}
              scrollEventThrottle={64}
              showsVerticalScrollIndicator={false}
              // Scrolling keeps the keyboard open. A tap on the thread closes it.
              keyboardDismissMode="none"
              keyboardShouldPersistTaps="handled"
              maintainVisibleContentPosition={
                rows.length > 0
                  ? {
                      // Reading older messages: hold the position. Near the
                      // bottom: slide to the new message instead of hiding it.
                      minIndexForVisible: 0,
                      autoscrollToTopThreshold: SCROLL_BUTTON_THRESHOLD,
                    }
                  : undefined
              }
              initialNumToRender={18}
              windowSize={9}
              removeClippedSubviews={Platform.OS === "android"}
              contentContainerStyle={{
                paddingTop: spacing.sm,
                // Inverted list: this is the space at the top, under the floating header.
                paddingBottom: headerHeight + spacing.sm,
                ...(rows.length === 0
                  ? {
                      flexGrow: 1,
                      // Inverted list: "flex-start" is the bottom, next to the input.
                      justifyContent: isHistoryLoading ? "flex-start" : "center",
                    }
                  : {}),
              }}
              // In an inverted list the header renders at the bottom: perfect spot for the typing bubble.
              ListHeaderComponent={
                typing.isOtherTyping ? <TypingBubble /> : undefined
              }
              ListEmptyComponent={emptyContent}
            />

            {showScrollDown ? (
              <Animated.View
                entering={FadeIn.duration(160)}
                exiting={FadeOut.duration(120)}
                style={{
                  position: "absolute",
                  right: spacing.lg,
                  bottom: spacing.md,
                }}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Scroll to latest message"
                  onPress={scrollToLatest}
                  style={{
                    width: ms(38),
                    height: ms(38),
                    borderRadius: ms(19),
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: colors.background,
                    borderWidth: 1,
                    borderColor: colors.cardBorder,
                    shadowColor: colors.shadow,
                    shadowOpacity: 0.18,
                    shadowOffset: { width: 0, height: 3 },
                    shadowRadius: ms(6),
                    elevation: 4,
                    // opacity: pressed ? 0.75 : 1,
                  }}
                >
                  <Ionicons
                    name="chevron-down"
                    size={ms(20)}
                    color={colors.text}
                  />
                </Pressable>
              </Animated.View>
            ) : null}
          </View>

          {/* Composer: one rounded box with the send button inside */}
          <View
            style={{
              paddingHorizontal: spacing.md,
              paddingTop: spacing.xs,
              paddingBottom: composerBottom,
            }}
          >
            <Animated.View
              style={[
                {
                  flexDirection: "row",
                  alignItems: "flex-end",
                  minHeight: ms(COMPOSER_HEIGHT),
                  borderRadius: ms(COMPOSER_HEIGHT / 2),
                  backgroundColor: colors.card,
                  borderWidth: 1,
                  paddingLeft: spacing.lg,
                  paddingRight: ms(5),
                },
                composerBorderStyle,
              ]}
            >
              <TextInput
                value={draft}
                onChangeText={updateDraft}
                onFocus={() => {
                  inputFocus.set(withTiming(1, { duration: 150 }));
                }}
                onBlur={() => {
                  inputFocus.set(withTiming(0, { duration: 150 }));
                }}
                placeholder="Type a message…"
                placeholderTextColor={colors.textMuted}
                selectionColor={colors.primary}
                accessibilityLabel="Message text"
                maxLength={MAX_MESSAGE_LENGTH}
                multiline
                // Multiline inputs add a new line on "return", so sending happens with the button only.
                style={{
                  flex: 1,
                  alignSelf: "center",
                  fontFamily: fonts.regular,
                  fontSize: ms(15),
                  color: colors.text,
                  maxHeight: ms(120),
                  paddingTop: ms(10),
                  paddingBottom: ms(10),
                  paddingRight: spacing.sm,
                }}
              />

              <PressableOpacity
                accessibilityRole="button"
                accessibilityLabel="Send message"
                accessibilityState={{ disabled: !canSend }}
                disabled={!canSend}
                hitSlop={6}
                pressedOpacity={0.85}
                pressedScale={0.9}
                onPress={send}
                style={{
                  width: ms(SEND_BUTTON_SIZE),
                  height: ms(SEND_BUTTON_SIZE),
                  borderRadius: ms(SEND_BUTTON_SIZE / 2),
                  marginBottom: (ms(COMPOSER_HEIGHT) - ms(SEND_BUTTON_SIZE)) / 2 - 1,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: canSend ? colors.primary : colors.cardBorder,
                }}
              >
                <Ionicons
                  name="arrow-up"
                  size={ms(21)}
                  color={canSend ? colors.textInverse : colors.textMuted}
                />
              </PressableOpacity>
            </Animated.View>
          </View>
        </KeyboardAvoidingView>

        {/* Header floats over the thread, so messages slide under the glass */}
        <View
          pointerEvents="box-none"
          style={{ position: "absolute", top: 0, left: 0, right: 0 }}
        >
          <LinearGradient
            pointerEvents="none"
            colors={[colors.surface, colors.surface, `${colors.surface}00`]}
            locations={[0, 0.55, 1]}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: headerHeight + ms(16),
            }}
          />

          <View
            pointerEvents="box-none"
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: spacing.sm,
              paddingTop: insets.top + spacing.xs,
              paddingHorizontal: spacing.md,
            }}
          >
            <IconButton
              icon="chevron-back"
              accessibilityLabel="Go back"
              onPress={goBack}
            />

            <PressableOpacity
              accessibilityRole="button"
              accessibilityLabel={`View ${contact.name}'s profile`}
              pressedOpacity={1}
              pressedScale={0.98}
              onPress={() =>
                router.push({
                  pathname: "/screen/profile/[id]",
                  params: { id: profileId },
                })
              }
              style={{
                flex: 1,
                minWidth: 0,
                height: ms(HEADER_PILL_HEIGHT),
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.sm,
                paddingLeft: ms(6),
                paddingRight: spacing.md,
              }}
            >
              <GlassSurface radius={ms(HEADER_PILL_HEIGHT / 2)} />
              <Pressable
                disabled={!contact.avatarUri}
                onPress={() => setAvatarOpen(true)}
                hitSlop={4}
                accessibilityRole="imagebutton"
                accessibilityLabel={`View ${contact.name}'s photo`}
              >
                <Avatar
                  name={contact.name}
                  uri={contact.avatarUri}
                  isOnline={Boolean(contact.isOnline)}
                />
              </Pressable>
              <View style={{ flex: 1, minWidth: 0 }}>
                <AppText
                  numberOfLines={1}
                  style={{
                    fontFamily: fonts.semiBold,
                    fontSize: ms(15),
                    lineHeight: ms(21),
                  }}
                >
                  {contact.name}
                </AppText>
                <AppText
                  variant="caption"
                  color={
                    typing.isOtherTyping || contact.isOnline
                      ? "success"
                      : "textMuted"
                  }
                  numberOfLines={1}
                  style={{ fontSize: ms(11), lineHeight: ms(16) }}
                >
                  {typing.isOtherTyping
                    ? "Typing…"
                    : contact.isOnline
                      ? "Online now"
                      : "Offline"}
                </AppText>
              </View>
              <Ionicons
                name="chevron-forward"
                size={ms(16)}
                color={colors.textMuted}
              />
            </PressableOpacity>
          </View>

          {/* Connection notice sits under the header so it never scrolls away */}
          {!socketConnected ? (
            <Animated.View
              pointerEvents="none"
              entering={FadeIn.duration(200)}
              exiting={FadeOut.duration(150)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                alignSelf: "center",
                gap: spacing.xs,
                marginTop: spacing.sm,
                paddingVertical: ms(5),
                paddingHorizontal: spacing.md,
                borderRadius: radii.pill,
                backgroundColor: colors.card,
                borderWidth: 1,
                borderColor: colors.cardBorder,
              }}
            >
              <Ionicons
                name="cloud-offline-outline"
                size={ms(14)}
                color={colors.textMuted}
              />
              <AppText variant="caption" color="textMuted">
                Reconnecting… messages may be delayed.
              </AppText>
            </Animated.View>
          ) : null}
        </View>

        {contact.avatarUri ? (
          <PhotoViewer
            visible={avatarOpen}
            photos={[contact.avatarUri]}
            onClose={() => setAvatarOpen(false)}
          />
        ) : null}
      </View>
    </View>
  );
}
