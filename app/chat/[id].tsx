import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { getAvatarPalette, getInitials } from '@/components/messages';
import { AppText } from '@/components/ui/AppText';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import {useChatMessages} from '@/api/chat/hooks/useChat';
import {profileFeatureApi} from '@/api/profile/api/profile.api';
import type {ChatMessage, MessageItem} from '@/components/messages/message.types';
import { fonts } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';
import { getDisplayName } from "@/utils/format";
import { navigateBack } from "@/utils/navigation";
import { lightImpactHaptic, selectionHaptic } from '@/utils/haptic';
import {useAuthStore} from '@/store/authStore';
import {notify} from '@/utils/notify';

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, spacing, radii, ms, isDark, isTablet } = useAppTheme();
  const insets = useSafeAreaInsets();
  const userId = useAuthStore((state) => state.user?.id);

  const profileQuery = useQuery({
    queryKey: ['profile', 'by-id', id],
    queryFn: () => profileFeatureApi.getProfileById(id),
    enabled: Boolean(id),
  });
  const historyQuery = useChatMessages(id, {page: 1, limit: 50});
  const contact = useMemo<MessageItem | undefined>(() => {
    const profile = profileQuery.data;
    if (!profile) return undefined;
    return {
      id,
      name: getDisplayName(profile),
      lastMessage: '', timestamp: '', unreadCount: 0,
      ...(profile.profilePhoto ? {avatarUri: profile.profilePhoto} : {}),
    };
  }, [id, profileQuery.data]);
  const messages = useMemo<ChatMessage[]>(() => {
    const response = historyQuery.data;
    const rows = Array.isArray(response) ? response : response && typeof response === 'object' && 'items' in response && Array.isArray(response.items) ? response.items : [];
    return rows.flatMap((row, index) => {
      if (!row || typeof row !== 'object') return [];
      const item = row as Record<string, unknown>;
      const sender = item.senderId ?? (item.sender as Record<string, unknown> | undefined)?.id;
      const text = item.message ?? item.text ?? item.content;
      if (typeof text !== 'string') return [];
      const date = new Date(String(item.createdAt ?? item.sentAt ?? ''));
      return [{
        id: String(item.id ?? item._id ?? `${id}-${index}`),
        text,
        time: Number.isNaN(date.getTime()) ? '' : date.toLocaleTimeString(undefined, {hour: 'numeric', minute: '2-digit'}),
        from: String(sender) === String(userId) ? 'me' : 'them',
      }];
    });
  }, [historyQuery.data, id, userId]);
  const [draft, setDraft] = useState('');
  const listRef = useRef<FlatList<ChatMessage>>(null);

  const goBack = useCallback(() => {
    selectionHaptic();
    navigateBack(router);
  }, []);

  const send = useCallback(() => {
    const text = draft.trim();
    if (!text) return;
    lightImpactHaptic();
    notify('Chat is read only for now', 'Messages load from your account. Real-time sending will be connected separately.');
  }, [draft]);

  if (profileQuery.isPending) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top + spacing.xl, paddingHorizontal: spacing.lg, gap: spacing.lg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <Skeleton width={ms(42)} height={ms(42)} radius={ms(21)} />
          <View style={{ flex: 1, gap: spacing.sm }}>
            <Skeleton width="46%" height={spacing.md} />
            <Skeleton width="28%" height={spacing.sm} />
          </View>
        </View>
        <Skeleton width="72%" height={ms(54)} />
        <Skeleton width="58%" height={ms(48)} style={{ alignSelf: 'flex-end' }} />
        <Skeleton width="66%" height={ms(50)} />
      </View>
    );
  }

  if (!contact) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: colors.background }}>
        <EmptyState
          icon="chatbubbles-outline"
          title="Conversation not found"
          message={profileQuery.isError ? 'Could not load this profile.' : 'This chat is no longer available.'}
          actionLabel="Back to messages"
          onAction={goBack}
        />
      </View>
    );
  }

  const palette = getAvatarPalette(contact.name, isDark);

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View
        style={{
          flex: 1,
          width: '100%',
          maxWidth: isTablet ? 720 : undefined,
          alignSelf: 'center',
        }}
      >
        {/* Chat header */}
        <View style={{ backgroundColor: colors.background, paddingTop: insets.top }}>
          <View
            style={{
              height: ms(60),
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.sm,
              paddingHorizontal: spacing.md,
              borderBottomWidth: StyleSheet.hairlineWidth,
              borderBottomColor: colors.border,
            }}
          >
            <Pressable
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              onPress={goBack}
              style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
            >
              <Ionicons name="arrow-back-outline" size={ms(23)} color={colors.text} />
            </Pressable>

            <View
              style={{
                width: ms(38),
                height: ms(38),
                borderRadius: ms(19),
                backgroundColor: palette.bg,
                borderWidth: 1,
                borderColor: palette.fg + '55',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AppText style={{ color: palette.fg, fontSize: ms(13), fontWeight: '600' }}>
                {getInitials(contact.name)}
              </AppText>
            </View>

            <View style={{ flex: 1, minWidth: 0 }}>
              <AppText
                variant="bodyMedium"
                numberOfLines={1}
                style={{ fontSize: ms(14), fontWeight: '600' }}
              >
                {contact.name}
              </AppText>
              <AppText
                variant="caption"
                color={contact.isOnline ? 'success' : 'textMuted'}
                numberOfLines={1}
                style={{ fontSize: ms(10) }}
              >
                {contact.isOnline ? 'Online now' : 'Last seen recently'}
              </AppText>
            </View>

            <Pressable
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Call ${contact.name}`}
              onPress={() => lightImpactHaptic()}
              style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1, padding: spacing.xs })}
            >
              <Ionicons name="call-outline" size={ms(20)} color={colors.primary} />
            </Pressable>
            <Pressable
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Video call ${contact.name}`}
              onPress={() => lightImpactHaptic()}
              style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1, padding: spacing.xs })}
            >
              <Ionicons name="videocam-outline" size={ms(21)} color={colors.primary} />
            </Pressable>
          </View>
        </View>

        <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
          {/* Thread */}
          <FlatList<ChatMessage>
            ref={listRef}
            data={messages}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingVertical: spacing.sm, gap: spacing.xs }}
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
            ListHeaderComponent={
              <View style={{ alignItems: 'center', paddingVertical: spacing.sm }}>
                <View
                  style={{
                    paddingHorizontal: spacing.md,
                    paddingVertical: spacing.xs,
                    borderRadius: radii.pill,
                    backgroundColor: colors.primarySoft,
                  }}
                >
                  <AppText
                    variant="caption"
                    color="primary"
                    style={{ fontSize: ms(10), fontWeight: '600' }}
                  >
                    TODAY
                  </AppText>
                </View>
              </View>
            }
            ListEmptyComponent={
              historyQuery.isError ? (
                <EmptyState icon="cloud-offline-outline" title="Could not load messages" message="Check your connection and try again." actionLabel="Try again" onAction={() => void historyQuery.refetch()} />
              ) : historyQuery.isPending ? (
                <View style={{ padding: spacing.lg, gap: spacing.md }}>
                  <Skeleton width="68%" height={ms(52)} />
                  <Skeleton width="54%" height={ms(48)} style={{ alignSelf: 'flex-end' }} />
                  <Skeleton width="74%" height={ms(52)} />
                </View>
              ) : (
                <EmptyState icon="chatbubbles-outline" title="No messages yet" message="Your conversation history will appear here." />
              )
            }
            renderItem={({ item, index }) => {
              const mine = item.from === 'me';
              return (
                <Animated.View
                  entering={FadeInUp.delay(Math.min(index, 10) * 25).duration(260)}
                  style={{
                    flexDirection: 'row',
                    justifyContent: mine ? 'flex-end' : 'flex-start',
                    paddingHorizontal: spacing.lg,
                    paddingVertical: spacing.xs,
                  }}
                >
                  <View
                    style={{
                      maxWidth: ms(262),
                      borderRadius: radii.lg,
                      borderBottomRightRadius: mine ? ms(4) : radii.lg,
                      borderBottomLeftRadius: mine ? radii.lg : ms(4),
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
                    <AppText
                      variant="caption"
                      style={{
                        alignSelf: 'flex-end',
                        marginTop: ms(3),
                        fontSize: ms(10),
                        color: mine ? 'rgba(255,255,255,0.82)' : colors.textMuted,
                      }}
                    >
                      {item.time}
                      {mine ? '  ✓✓' : ''}
                    </AppText>
                  </View>
                </Animated.View>
              );
            }}
          />

          {/* Composer */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'flex-end',
              gap: spacing.sm,
              paddingHorizontal: spacing.lg,
              paddingTop: spacing.sm,
              paddingBottom: insets.bottom + spacing.sm,
              backgroundColor: colors.background,
              borderTopWidth: StyleSheet.hairlineWidth,
              borderTopColor: colors.border,
            }}
          >
            <Pressable
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Attach a file"
              onPress={() => lightImpactHaptic()}
              style={({ pressed }) => ({
                width: ms(40),
                height: ms(40),
                borderRadius: ms(20),
                backgroundColor: colors.card,
                borderWidth: 1,
                borderColor: colors.cardBorder,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <Ionicons name="add-outline" size={ms(22)} color={colors.textMuted} />
            </Pressable>

            <View
              style={{
                flex: 1,
                minHeight: ms(40),
                maxHeight: ms(88),
                borderRadius: radii.lg,
                backgroundColor: colors.card,
                borderWidth: 1,
                borderColor: colors.cardBorder,
                paddingHorizontal: spacing.md,
                justifyContent: 'center',
              }}
            >
              <TextInput
                value={draft}
                onChangeText={setDraft}
                placeholder="Type a message…"
                placeholderTextColor={colors.textMuted}
                accessibilityLabel="Message text"
                multiline
                returnKeyType="send"
                onSubmitEditing={send}
                style={{
                  fontFamily: fonts.regular,
                  fontSize: ms(13),
                  color: colors.text,
                  maxHeight: ms(80),
                  paddingVertical: spacing.sm,
                }}
              />
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Send message"
              disabled={draft.trim().length === 0}
              onPress={send}
              style={({ pressed }) => ({
                width: ms(42),
                height: ms(42),
                borderRadius: ms(21),
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: draft.trim() ? colors.primary : colors.cardBorder,
                opacity: pressed ? 0.75 : 1,
              })}
            >
              <Ionicons
                name="send-outline"
                size={ms(18)}
                color={draft.trim() ? colors.textInverse : colors.textMuted}
              />
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </View>
    </View>
  );
}
