import { useCallback, useEffect, useRef } from 'react';
import * as Notifications from 'expo-notifications';
import { router, usePathname } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';

import { SOCKET_EVENTS } from '@/services/sockets/socket.events';
import { useSocketEvents } from '@/services/sockets/useSocketEvents';
import { registerForPushNotificationsAsync } from '@/services/notifications/expoNotifications';
import { useChatStore } from '@/api/chat/store/chat.store';
import { useNotificationsStore } from '@/api/notifications/store/notifications.store';
import { queryKeys } from '@/hooks/queries/queryKeys';
import { selectIsLoggedIn, useAuthStore } from '@/store/authStore';

const NOTIFICATION_TITLE = 'New message';

/**
 * Registers for push notifications once per signed-in user and wires up
 * notification tap handling (opens the chat screen for message notifications).
 */
export function usePushNotifications() {
  const isLoggedIn = useAuthStore(selectIsLoggedIn);
  const userId = useAuthStore((s) => s.user?.id);

  // Tap handling should stay mounted across navigation; it doesn't depend on
  // the current route.
  useEffect(() => {
    const responseSubscription =
      Notifications.addNotificationResponseReceivedListener((response) => {
        const data =
          response.notification.request.content.data as
            | { conversationId?: string; userId?: string; type?: string }
            | undefined;
        if (data?.conversationId) {
          router.push({
            pathname: '/chat/[id]',
            params: {
              id: data.userId ?? '',
              conversationId: data.conversationId,
            },
          });
        } else if (
          data?.type === 'interest_received' ||
          data?.type === 'like_received'
        ) {
          router.push('/(tabs)/matches');
        } else {
          router.push('/(tabs)/notifications');
        }
      });

    return () => responseSubscription.remove();
  }, []);

  // Only ask for notification permission after sign-in, and never as a side
  // effect of changing screens.
  useEffect(() => {
    if (!isLoggedIn || !userId) return;
    void registerForPushNotificationsAsync(userId);
  }, [isLoggedIn, userId]);
}

/**
 * Keeps the app-level badge count in sync with unread messages + notifications,
 * and invalidates badge-count queries when real-time socket events arrive.
 */
export function useBadgeSync() {
  const { listenEvent } = useSocketEvents();
  const queryClient = useQueryClient();
  const chatUnread = useChatStore((s) => s.unreadCount);
  const notifUnread = useNotificationsStore((s) => s.unreadCount);

  // Sync native app badge whenever either unread count changes.
  useEffect(() => {
    const total = chatUnread + notifUnread;
    void Notifications.setBadgeCountAsync(total);
  }, [chatUnread, notifUnread]);

  // On new message: re-fetch the chat unread count so the badge updates.
  useEffect(() => {
    const stop = listenEvent(SOCKET_EVENTS.MESSAGE_NEW, () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.chat.unreadCount() });
    });
    return () => stop();
  }, [listenEvent, queryClient]);

  // On new notification: re-fetch the notification unread count so the badge updates.
  useEffect(() => {
    const stop = listenEvent(SOCKET_EVENTS.NOTIFICATION_NEW, () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.unreadCount() });
    });
    return () => stop();
  }, [listenEvent, queryClient]);
}

/**
 * Shows a local notification when a new message arrives over the socket and the
 * user is not currently viewing that conversation's chat screen.
 */
export function useNewMessageNotifications() {
  const { listenEvent } = useSocketEvents();
  const pathname = usePathname();
  const notifiedRef = useRef<Set<string>>(new Set());

  const showNotification = useCallback(
    async (payload: {
      conversationId?: string;
      fromUserId?: string;
      content?: string;
    }) => {
      const conversationId = payload.conversationId;
      if (!conversationId) return;

      // Don't notify if the user is already viewing this conversation.
      const isInThisChat =
        pathname === `/chat/${conversationId}` ||
        pathname.startsWith('/chat/') &&
          pathname.includes(conversationId);
      if (isInThisChat) return;

      // Avoid duplicate notifications for the same message.
      if (notifiedRef.current.has(conversationId)) return;
      notifiedRef.current.add(conversationId);
      setTimeout(() => notifiedRef.current.delete(conversationId), 30_000);

      await Notifications.scheduleNotificationAsync({
        content: {
          title: NOTIFICATION_TITLE,
          body:
            payload.content ?? 'You have a new message.',
          data: { conversationId, fromUserId: payload.fromUserId },
          sound: true,
        },
        trigger: null, // immediate delivery
      });
    },
    [pathname],
  );

  useEffect(() => {
    const stop = listenEvent(SOCKET_EVENTS.MESSAGE_NEW, (raw) => {
      const nested =
        (raw as { message?: unknown }).message ??
        (raw as Record<string, unknown>);
      const data = nested as {
        conversationId?: string;
        fromUserId?: string;
        content?: string;
        message?: string;
        text?: string;
      };
      void showNotification({
        conversationId: data.conversationId,
        fromUserId: data.fromUserId,
        content: data.content ?? data.message ?? data.text,
      });
    });

    return () => stop();
  }, [listenEvent, showNotification]);
}
