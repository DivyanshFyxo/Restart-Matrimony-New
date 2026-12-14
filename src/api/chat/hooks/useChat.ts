import { useQuery } from "@tanstack/react-query";

import { chatApi } from "../api/chat.api";
import type { ChatPageParams, ConversationsParams } from "../api/chat.type";
import { useAuthStore } from "@/store/authStore";
import { useChatStore } from "../store/chat.store";

import { queryKeys } from "@/hooks/queries/queryKeys";

export const chatMessagesQueryKey = (
  conversationId: string,
  page = 1,
  limit = 50,
  userId = "anonymous",
) => [...queryKeys.chat.messages(conversationId), page, limit, userId] as const;

export function useConversations(params: ConversationsParams = {}, enabled = true) {
  const userId = useAuthStore((state) => state.user?.id ?? "anonymous");
  const setConversations = useChatStore((state) => state.setConversations);
  const setLoading = useChatStore((state) => state.setLoading);
  const setError = useChatStore((state) => state.setError);
  return useQuery({
    queryKey: [
      ...queryKeys.chat.conversations(),
      params.page ?? 1,
      params.limit ?? 20,
      params.unreadOnly ?? false,
      userId,
    ],
    queryFn: async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await chatApi.conversations(params);
        if (useAuthStore.getState().user?.id === userId)
          setConversations(response.items);
        return response;
      } catch (error) {
        if (useAuthStore.getState().user?.id === userId) {
          setError(
            error instanceof Error
              ? error.message
              : "Could not load conversations",
          );
        }
        throw error;
      } finally {
        if (useAuthStore.getState().user?.id === userId) setLoading(false);
      }
    },
    staleTime: 30_000,
    enabled,
  });
}

export function useChatMessages(
  conversationId: string,
  params: ChatPageParams = {},
  recipientUserId?: string,
) {
  const userId = useAuthStore((state) => state.user?.id ?? "anonymous");
  const setMessages = useChatStore((state) => state.setMessages);
  const setLoading = useChatStore((state) => state.setLoading);
  const setError = useChatStore((state) => state.setError);
  // No conversation yet (e.g. opened from search results): the endpoint is
  // addressed by recipient user id, so load/key by that instead of staying
  // disabled forever on an empty conversationId.
  const effectiveConversationId = conversationId || recipientUserId || "";
  return useQuery({
    queryKey: chatMessagesQueryKey(
      effectiveConversationId,
      params.page ?? 1,
      params.limit ?? 50,
      userId,
    ),
    queryFn: async () => {
      setLoading(true);
      setError(null);
      try {
        // The messages endpoint is addressed by the other participant's user id,
        // not by the conversation id returned in each message.
        const response = await chatApi.messages(
          recipientUserId || conversationId,
          params,
        );
        if (useAuthStore.getState().user?.id === userId)
          setMessages(effectiveConversationId, response.items);
        return response;
      } catch (error) {
        if (useAuthStore.getState().user?.id === userId) {
          setError(
            error instanceof Error ? error.message : "Could not load messages",
          );
        }
        throw error;
      } finally {
        if (useAuthStore.getState().user?.id === userId) setLoading(false);
      }
    },
    enabled: Boolean(effectiveConversationId),
    staleTime: 0,
  });
}

export function useChatUnreadCount(enabled = true) {
  const userId = useAuthStore((state) => state.user?.id ?? "anonymous");
  const setUnreadCount = useChatStore((state) => state.setUnreadCount);
  return useQuery({
    queryKey: [...queryKeys.chat.unreadCount(), userId],
    queryFn: async () => {
      const response = await chatApi.unreadCount();
      if (useAuthStore.getState().user?.id === userId)
        setUnreadCount(response.count);
      return response;
    },
    staleTime: 30_000,
    enabled,
  });
}

export function useSearchChatMessages(keyword: string, userId?: string) {
  const sessionUserId = useAuthStore((state) => state.user?.id ?? "anonymous");
  return useQuery({
    queryKey: [
      ...queryKeys.chat.all,
      "search-messages",
      keyword,
      userId ?? "all",
      sessionUserId,
    ],
    queryFn: () => chatApi.searchMessages(keyword, userId),
    enabled: keyword.trim().length > 0,
  });
}

export function useChatStats(range = "month") {
  const userId = useAuthStore((state) => state.user?.id ?? "anonymous");
  return useQuery({
    queryKey: [...queryKeys.chat.all, "stats", range, userId],
    queryFn: () => chatApi.stats(range),
  });
}

export function useSearchChatProfiles(
  keyword: string,
  params: ChatPageParams = {},
) {
  const userId = useAuthStore((state) => state.user?.id ?? "anonymous");
  return useQuery({
    queryKey: [
      ...queryKeys.chat.all,
      "search-profiles",
      keyword,
      params.page ?? 1,
      params.limit ?? 20,
      userId,
    ],
    queryFn: () => chatApi.searchProfiles(keyword, params),
    // API requires at least 2 characters — don't fire (and 400) below that.
    enabled: keyword.trim().length >= 2,
  });
}
