import { extractApiData } from '@/api/client/apiResponse';
import { apiClient } from '@/api/client/client';
import { API_ENDPOINTS } from '@/api/client/endpoints';
import type { ChatConversation, ChatMessageRecord, ChatPage, ChatPageParams, ChatProfile, ConversationsParams } from './chat.type';

function asPage<T>(value: unknown): ChatPage<T> {
  if (Array.isArray(value)) return { items: value as T[] };
  if (!value || typeof value !== 'object') return { items: [] };
  const raw = value as Record<string, unknown>;
  const items = Array.isArray(raw.items) ? raw.items : Array.isArray(raw.messages) ? raw.messages : Array.isArray(raw.conversations) ? raw.conversations : [];
  const pagination = raw.pagination && typeof raw.pagination === 'object'
    ? raw.pagination as ChatPage<T>['pagination'] : undefined;
  return { ...raw, items: items as T[], ...(pagination ? { pagination } : {}) };
}

export const chatApi = {
  async conversations(params: ConversationsParams = {}): Promise<ChatPage<ChatConversation>> {
    const { data } = await apiClient.get<unknown>(API_ENDPOINTS.CHAT.CONVERSATIONS, {
      params: { page: 1, limit: 20, unreadOnly: false, ...params },
    });
    return asPage<ChatConversation>(extractApiData<unknown>(data));
  },

  async messages(conversationId: string, params: ChatPageParams = {}): Promise<ChatPage<ChatMessageRecord>> {
    const { data } = await apiClient.get<unknown>(API_ENDPOINTS.CHAT.CONVERSATION_MESSAGES(encodeURIComponent(conversationId)), {
      params: { page: 1, limit: 50, ...params },
    });
    return asPage<ChatMessageRecord>(extractApiData<unknown>(data));
  },

  async unreadCount() {
    const { data } = await apiClient.get<unknown>(API_ENDPOINTS.CHAT.UNREAD_COUNT);
    const value = extractApiData<unknown>(data);
    if (typeof value === 'number') return { count: value };
    const raw = value && typeof value === 'object' ? value as Record<string, unknown> : {};
    return { ...raw, count: typeof raw.count === 'number' ? raw.count : typeof raw.unreadCount === 'number' ? raw.unreadCount : 0 };
  },

  async searchMessages(keyword: string, userId?: string) {
    const { data } = await apiClient.get<unknown>(API_ENDPOINTS.CHAT.SEARCH_MESSAGES, { params: { keyword, ...(userId ? { userId } : {}) } });
    return asPage<ChatMessageRecord>(extractApiData<unknown>(data));
  },

  async stats(range = 'month') {
    const { data } = await apiClient.get<unknown>(API_ENDPOINTS.CHAT.STATS, { params: { range } });
    return extractApiData<unknown>(data);
  },

  async searchProfiles(keyword: string, params: { page?: number; limit?: number } = {}) {
    const { data } = await apiClient.get<unknown>(API_ENDPOINTS.CHAT.SEARCH_PROFILES, { params: { keyword, ...params } });
    return asPage<ChatProfile>(extractApiData<unknown>(data));
  },
};
