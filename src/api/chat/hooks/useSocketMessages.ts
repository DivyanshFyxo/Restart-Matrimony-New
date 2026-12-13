import { useEffect, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { useAuthStore } from '@/store/authStore';

import { SOCKET_EVENTS } from '@/services/sockets/socket.events';
import { useSocketEvents } from '@/services/sockets/useSocketEvents';
import type { ChatMessageRecord, ChatPage } from '../api/chat.type';
import type { NewSocketMessage, SocketMessagePayload } from '@/services/sockets/socket.types';
import { useChatStore } from '../store/chat.store';
import { chatMessagesQueryKey } from './useChat';

function messageFrom(payload: NewSocketMessage): SocketMessagePayload {
  const nested = (payload as { message?: unknown }).message;
  return (nested && typeof nested === 'object' ? nested : payload) as SocketMessagePayload;
}

function upsertMessage(page: ChatPage<ChatMessageRecord> | undefined, message: ChatMessageRecord) {
  if (!page) return page;
  const id = String(message.id ?? message.messageId ?? '');
  const index = page.items.findIndex((item) => String(item.id ?? item.messageId ?? '') === id && id.length > 0);
  const content = message.content ?? message.message ?? message.text;
  const senderId = message.senderId ?? message.userId;
  const optimisticIndex = index < 0 ? page.items.findIndex((item) =>
    item.status === 'sending' && (item.content ?? item.message ?? item.text) === content &&
    String(item.senderId ?? item.userId ?? '') === String(senderId ?? ''),
  ) : -1;
  const replacementIndex = index >= 0 ? index : optimisticIndex;
  if (replacementIndex >= 0) {
    const items = [...page.items];
    items[replacementIndex] = message;
    return { ...page, items };
  }
  // Newest-first to match the inverted list, which renders index 0 at the bottom.
  return { ...page, items: [message, ...page.items] };
}

export function useSocketMessages(conversationId: string, page = 1, limit = 50) {
  const { listenEvent } = useSocketEvents();
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id ?? 'anonymous');
  const appendMessage = useChatStore((state) => state.appendMessage);
  const updateMessage = useChatStore((state) => state.updateMessage);
  const removeMessage = useChatStore((state) => state.removeMessage);
  const queryKey = useMemo(() => chatMessagesQueryKey(conversationId, page, limit, userId), [conversationId, limit, page, userId]);

  useEffect(() => {
    if (!conversationId) return;
    const add = (payload: NewSocketMessage) => {
      const raw = messageFrom(payload);
      const targetConversation = String(raw.conversationId ?? '');
      if (targetConversation !== conversationId) return;
      const message: ChatMessageRecord = {
        ...raw,
        id: String(raw.id ?? raw.messageId ?? `server-${Date.now()}`),
        conversationId: targetConversation,
        ...(raw.fromUserId ?? raw.senderId ?? raw.userId
          ? { senderId: String(raw.fromUserId ?? raw.senderId ?? raw.userId) }
          : {}),
        ...(raw.content ?? raw.message ?? raw.text ? { content: String(raw.content ?? raw.message ?? raw.text) } : {}),
      };
      appendMessage(conversationId, message);
      queryClient.setQueryData<ChatPage<ChatMessageRecord>>(queryKey, (current) => upsertMessage(current, message));
    };
    const edit = (payload: NewSocketMessage) => {
      const raw = messageFrom(payload);
      if (String(raw.conversationId ?? '') !== conversationId) return;
      const messageId = String(raw.id ?? raw.messageId ?? '');
      if (!messageId) return;
      const patch = { ...raw, content: String(raw.content ?? raw.message ?? raw.text ?? '') };
      updateMessage(conversationId, messageId, patch);
      queryClient.setQueryData<ChatPage<ChatMessageRecord>>(queryKey, (current) => current && ({
        ...current,
        items: current.items.map((item) => String(item.id ?? item.messageId ?? '') === messageId ? { ...item, ...patch } : item),
      }));
    };
    const remove = (payload: { conversationId?: string; messageId: string }) => {
      if (payload.conversationId && String(payload.conversationId) !== conversationId) return;
      removeMessage(conversationId, payload.messageId);
      queryClient.setQueryData<ChatPage<ChatMessageRecord>>(queryKey, (current) => current && ({
        ...current,
        items: current.items.filter((item) => String(item.id ?? item.messageId ?? '') !== payload.messageId),
      }));
    };

    const cleanups = [
      listenEvent(SOCKET_EVENTS.MESSAGE_NEW, add),
      listenEvent(SOCKET_EVENTS.MESSAGE_EDITED, edit),
      listenEvent(SOCKET_EVENTS.MESSAGE_DELETED, remove),
    ];
    return () => cleanups.forEach((cleanup) => cleanup());
  }, [appendMessage, conversationId, limit, listenEvent, page, queryClient, queryKey, removeMessage, updateMessage, userId]);
}
