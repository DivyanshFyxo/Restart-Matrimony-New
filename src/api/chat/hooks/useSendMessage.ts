import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useAuthStore } from "@/store/authStore";

import { useChatStore } from "../store/chat.store";
import { SOCKET_EVENTS } from "@/services/sockets/socket.events";
import { useSocketEvents } from "@/services/sockets/useSocketEvents";
import type { ChatMessageRecord, ChatPage } from "../api/chat.type";
import { chatMessagesQueryKey } from "./useChat";

type SendContext = {
  optimisticMessage: ChatMessageRecord;
  previous?: ChatPage<ChatMessageRecord>;
};

function withMessage(
  page: ChatPage<ChatMessageRecord> | undefined,
  message: ChatMessageRecord,
): ChatPage<ChatMessageRecord> | undefined {
  if (!page) return page;
  const serverId = String(message.id ?? message.messageId ?? "");
  const existingIndex = serverId
    ? page.items.findIndex(
        (item) => String(item.id ?? item.messageId ?? "") === serverId,
      )
    : -1;
  if (existingIndex >= 0) {
    let keptExisting = false;
    const items = page.items.flatMap((item) => {
      if (String(item.id ?? item.messageId ?? "") !== serverId) return [item];
      if (keptExisting) return [];
      keptExisting = true;
      return [{ ...item, ...message }];
    });
    return { ...page, items };
  }
  const optimisticIndex = page.items.findIndex((item) =>
    item.status === "sending" &&
    String(item.content ?? item.message ?? item.text ?? "") ===
      String(message.content ?? message.message ?? message.text ?? "") &&
    String(item.senderId ?? item.userId ?? "") ===
      String(message.senderId ?? message.userId ?? ""),
  );
  if (optimisticIndex < 0) return { ...page, items: [message, ...page.items] };
  const items = [...page.items];
  items[optimisticIndex] = message;
  return { ...page, items };
}

function reconcilePage(
  page: ChatPage<ChatMessageRecord> | undefined,
  optimisticId: string,
  message: ChatMessageRecord,
): ChatPage<ChatMessageRecord> | undefined {
  if (!page) return page;
  const serverId = String(message.id ?? message.messageId ?? "");
  let placed = false;
  const items = page.items.flatMap((item) => {
    const itemId = String(item.id ?? item.messageId ?? "");
    if (itemId === optimisticId) {
      if (placed || (serverId && page.items.some((candidate) =>
        String(candidate.id ?? candidate.messageId ?? "") === serverId))) return [];
      placed = true;
      return [message];
    }
    if (serverId && itemId === serverId) {
      if (placed) return [];
      placed = true;
      return [message];
    }
    return [item];
  });
  if (!placed) items.unshift(message);
  return { ...page, items };
}

export function useSendMessage(conversationId: string, recipientUserId = conversationId, page = 1, limit = 50) {
  const { sendEvent } = useSocketEvents();
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id ?? "");
  const appendMessage = useChatStore((state) => state.appendMessage);
  const reconcileMessage = useChatStore((state) => state.reconcileMessage);
  const removeMessage = useChatStore((state) => state.removeMessage);
  const queryKey = chatMessagesQueryKey(
    conversationId,
    page,
    limit,
    userId || "anonymous",
  );

  return useMutation<ChatMessageRecord, Error, string, SendContext>({
    mutationFn: async (content) => {
      const cleaned = content.trim();
      if (!cleaned) throw new Error("Enter a message before sending.");
      if (cleaned.length > 2000)
        throw new Error("Messages cannot exceed 2000 characters.");
      const ack = await sendEvent(SOCKET_EVENTS.MESSAGE_SEND, {
        toUserId: recipientUserId,
        content: cleaned,
      });
      const message = (ack.data ?? {}) as Record<string, unknown>;
      return {
        ...message,
        id: String(message.id ?? message.messageId ?? `server-${Date.now()}`),
        conversationId: String(message.conversationId ?? conversationId),
        senderId: String(message.fromUserId ?? message.senderId ?? userId),
        content: String(message.content ?? cleaned),
        status: "sent",
      } as ChatMessageRecord;
    },
    onMutate: async (content) => {
      await queryClient.cancelQueries({ queryKey });
      const previous =
        queryClient.getQueryData<ChatPage<ChatMessageRecord>>(queryKey);
      const optimisticMessage: ChatMessageRecord = {
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        conversationId,
        senderId: userId,
        content: content.trim(),
        createdAt: new Date().toISOString(),
        status: "sending",
      };
      appendMessage(conversationId, optimisticMessage);
      queryClient.setQueryData<ChatPage<ChatMessageRecord>>(
        queryKey,
        (current) => withMessage(current, optimisticMessage),
      );
      return { optimisticMessage, previous };
    },
    onError: (_error, _content, context) => {
      if (!context) return;
      const localId = String(context.optimisticMessage.id);
      removeMessage(conversationId, localId);
      queryClient.setQueryData(queryKey, context.previous);
    },
    onSuccess: (message, _content, context) => {
      if (!context) return;
      reconcileMessage(
        conversationId,
        String(context.optimisticMessage.id),
        message,
      );
      queryClient.setQueryData<ChatPage<ChatMessageRecord>>(
        queryKey,
        (current) =>
          reconcilePage(current, String(context.optimisticMessage.id), message),
      );
    },
  });
}

export function useEditMessage(conversationId: string, page = 1, limit = 50) {
  const { sendEvent } = useSocketEvents();
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id ?? "anonymous");
  const queryKey = chatMessagesQueryKey(conversationId, page, limit, userId);
  return useMutation<unknown, Error, { messageId: string; content: string }>({
    mutationFn: async ({ messageId, content }) => {
      const cleaned = content.trim();
      if (!cleaned) throw new Error("Enter a message before saving.");
      if (cleaned.length > 2000)
        throw new Error("Messages cannot exceed 2000 characters.");
      return await sendEvent(SOCKET_EVENTS.MESSAGE_EDIT, {
        messageId,
        content: cleaned,
      });
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey });
    },
  });
}

export function useDeleteMessage(conversationId: string, page = 1, limit = 50) {
  const { sendEvent } = useSocketEvents();
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id ?? "anonymous");
  const queryKey = chatMessagesQueryKey(conversationId, page, limit, userId);
  return useMutation<unknown, Error, string>({
    mutationFn: async (messageId) => {
      return await sendEvent(SOCKET_EVENTS.MESSAGE_DELETE, {
        messageId,
      });
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey });
    },
  });
}
