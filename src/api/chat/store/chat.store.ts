import { create } from 'zustand';

import type { ChatConversation, ChatMessageRecord } from '../api/chat.type';

type ChatState = {
  conversations: ChatConversation[];
  messagesByConversation: Record<string, ChatMessageRecord[]>;
  typingByConversation: Record<string, string[]>;
  presenceByUser: Record<string, { isOnline: boolean; lastSeenAt?: string | null }>;
  unreadCount: number;
  isLoading: boolean;
  error: string | null;
  setConversations: (items: ChatConversation[]) => void;
  setMessages: (conversationId: string, items: ChatMessageRecord[]) => void;
  appendMessage: (conversationId: string, message: ChatMessageRecord) => void;
  reconcileMessage: (conversationId: string, optimisticId: string, message: ChatMessageRecord) => void;
  updateMessage: (conversationId: string, messageId: string, patch: Partial<ChatMessageRecord>) => void;
  removeMessage: (conversationId: string, messageId: string) => void;
  setTyping: (conversationId: string, userId: string, isTyping: boolean) => void;
  setPresence: (userId: string, presence: { isOnline: boolean; lastSeenAt?: string | null }) => void;
  setUnreadCount: (count: number) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clear: () => void;
};

export const useChatStore = create<ChatState>((set) => ({
  conversations: [],
  messagesByConversation: {},
  typingByConversation: {},
  presenceByUser: {},
  unreadCount: 0,
  isLoading: false,
  error: null,
  setConversations: (conversations) => set({ conversations, error: null }),
  setMessages: (conversationId, items) => set((state) => ({
    messagesByConversation: { ...state.messagesByConversation, [conversationId]: items },
    error: null,
  })),
  appendMessage: (conversationId, message) => set((state) => {
    const current = state.messagesByConversation[conversationId] ?? [];
    const messageId = String(message.id ?? message.messageId ?? '');
    if (messageId && current.some((item) => String(item.id ?? item.messageId ?? '') === messageId)) return state;
    const content = message.content ?? message.message ?? message.text;
    const senderId = message.senderId ?? message.userId;
    const optimisticIndex = current.findIndex((item) =>
      item.status === 'sending' && (item.content ?? item.message ?? item.text) === content &&
      String(item.senderId ?? item.userId ?? '') === String(senderId ?? ''),
    );
    const next = [...current];
    if (optimisticIndex >= 0) next[optimisticIndex] = message;
    else next.unshift(message);
    return { messagesByConversation: { ...state.messagesByConversation, [conversationId]: next } };
  }),
  reconcileMessage: (conversationId, optimisticId, message) => set((state) => {
    const current = state.messagesByConversation[conversationId] ?? [];
    const serverId = String(message.id ?? message.messageId ?? '');
    let placed = false;
    const next = current.flatMap((item) => {
      const itemId = String(item.id ?? item.messageId ?? '');
      if (itemId === optimisticId) {
        if (placed || (serverId && current.some((candidate) =>
          String(candidate.id ?? candidate.messageId ?? '') === serverId))) return [];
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
    if (!placed) next.unshift(message);
    return { messagesByConversation: { ...state.messagesByConversation, [conversationId]: next } };
  }),
  updateMessage: (conversationId, messageId, patch) => set((state) => ({
    messagesByConversation: {
      ...state.messagesByConversation,
      [conversationId]: (state.messagesByConversation[conversationId] ?? []).map((item) =>
        String(item.id ?? item.messageId ?? '') === messageId ? { ...item, ...patch } : item,
      ),
    },
  })),
  removeMessage: (conversationId, messageId) => set((state) => ({
    messagesByConversation: {
      ...state.messagesByConversation,
      [conversationId]: (state.messagesByConversation[conversationId] ?? []).filter(
        (item) => String(item.id ?? item.messageId ?? '') !== messageId,
      ),
    },
  })),
  setTyping: (conversationId, userId, isTyping) => set((state) => {
    const current = state.typingByConversation[conversationId] ?? [];
    const next = isTyping
      ? current.includes(userId) ? current : [...current, userId]
      : current.filter((id) => id !== userId);
    return { typingByConversation: { ...state.typingByConversation, [conversationId]: next } };
  }),
  setPresence: (userId, presence) => set((state) => ({
    presenceByUser: { ...state.presenceByUser, [userId]: presence },
  })),
  setUnreadCount: (unreadCount) => set({ unreadCount }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  clear: () => set({ conversations: [], messagesByConversation: {}, typingByConversation: {}, presenceByUser: {}, unreadCount: 0, isLoading: false, error: null }),
}));
