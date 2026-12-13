import { useEffect, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { useAuthStore } from '@/store/authStore';
import { queryKeys } from '@/hooks/queries/queryKeys';
import { SOCKET_EVENTS } from '@/services/sockets/socket.events';
import { useSocketEvents } from '@/services/sockets/useSocketEvents';
import type { NewSocketMessage } from '@/services/sockets/socket.types';

import type { ChatMessageRecord, ChatPage } from '../api/chat.type';
import { useChatStore } from '../store/chat.store';
import { chatMessagesQueryKey } from './useChat';

export function useReadReceipts(conversationId: string, recipientUserId: string, page = 1, limit = 50) {
  const { isConnected, sendEvent, listenEvent } = useSocketEvents();
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id ?? 'anonymous');
  const updateMessage = useChatStore((state) => state.updateMessage);
  const queryKey = useMemo(() => chatMessagesQueryKey(conversationId, page, limit, userId), [conversationId, limit, page, userId]);

  useEffect(() => {
    if (!conversationId || !recipientUserId || !isConnected) return;
    void sendEvent(SOCKET_EVENTS.CONVERSATION_READ, { userId: recipientUserId })
      .then(() => {
        queryClient.setQueryData<ChatPage<ChatMessageRecord>>(queryKey, (current) => current && ({
          ...current,
          items: current.items.map((item) =>
            String(item.senderId ?? item.fromUserId ?? item.userId ?? '') !== String(userId)
              ? { ...item, isRead: true, readAt: new Date().toISOString() }
              : item,
          ),
        }));
        return queryClient.invalidateQueries({ queryKey: queryKeys.chat.unreadCount() });
      })
      .catch(() => undefined);
  }, [conversationId, isConnected, queryClient, queryKey, recipientUserId, sendEvent, userId]);

  useEffect(() => {
    if (!conversationId) return;
    const markIncomingMessageRead = (payload: NewSocketMessage) => {
      const nested = (payload as { message?: unknown }).message;
      const message = (nested && typeof nested === 'object' ? nested : payload) as Record<string, unknown>;
      if (String(message.conversationId ?? '') !== conversationId) return;
      if (String(message.fromUserId ?? message.senderId ?? message.userId ?? '') === String(userId)) return;
      const messageId = message.id ?? message.messageId;
      if (messageId == null) return;
      void sendEvent(SOCKET_EVENTS.MESSAGE_READ, { messageId: String(messageId) })
        .then((ack) => {
          const data = ack.data as Record<string, unknown> | undefined;
          const readId = String(data?.id ?? data?.messageId ?? messageId);
          const readAt = typeof data?.readAt === 'string' ? data.readAt : new Date().toISOString();
          updateMessage(conversationId, readId, { isRead: true, readAt });
          queryClient.setQueryData<ChatPage<ChatMessageRecord>>(queryKey, (current) => current && ({
            ...current,
            items: current.items.map((item) => String(item.id ?? item.messageId ?? '') === readId
              ? { ...item, isRead: true, readAt }
              : item),
          }));
        })
        .catch(() => undefined);
    };

    const updateRead = (messageId?: string) => {
      const current = queryClient.getQueryData<ChatPage<ChatMessageRecord>>(queryKey);
      const ids = (current?.items ?? [])
        .filter((item) => String(item.senderId ?? item.fromUserId ?? item.userId ?? '') === String(userId))
        .filter((item) => !messageId || String(item.id ?? item.messageId ?? '') === messageId)
        .map((item) => String(item.id ?? item.messageId ?? ''))
        .filter(Boolean);
      ids.forEach((id) => updateMessage(conversationId, id, { isRead: true, readAt: new Date().toISOString() }));
      queryClient.setQueryData<ChatPage<ChatMessageRecord>>(queryKey, (current) => current && ({
        ...current,
        items: current.items.map((item) =>
          String(item.senderId ?? item.fromUserId ?? item.userId ?? '') === String(userId) &&
          (!messageId || String(item.id ?? item.messageId ?? '') === messageId)
          ? { ...item, isRead: true, readAt: new Date().toISOString() }
          : item),
      }));
    };

    const receipt = (payload: { conversationId?: string; messageId?: string; readBy?: string; readAt?: string }) => {
      if (String(payload.conversationId ?? '') === conversationId && String(payload.readBy ?? '') !== String(userId)) {
        updateRead(payload.messageId);
      }
    };
    const conversationReceipt = (payload: { conversationId?: string; readBy?: string }) => {
      if (String(payload.conversationId ?? '') === conversationId && String(payload.readBy ?? '') !== String(userId)) {
        updateRead();
      }
    };

    const cleanups = [
      listenEvent(SOCKET_EVENTS.MESSAGE_NEW, markIncomingMessageRead),
      listenEvent(SOCKET_EVENTS.MESSAGE_READ_RECEIPT, receipt),
      listenEvent(SOCKET_EVENTS.CONVERSATION_READ_RECEIPT, conversationReceipt),
    ];
    return () => cleanups.forEach((cleanup) => cleanup());
  }, [conversationId, listenEvent, queryClient, queryKey, sendEvent, updateMessage, userId]);
}
