import { create } from 'zustand';

import type { ChatConversation, ChatMessageRecord } from '../api/chat.type';

type ChatState = {
  conversations: ChatConversation[];
  messagesByConversation: Record<string, ChatMessageRecord[]>;
  unreadCount: number;
  isLoading: boolean;
  error: string | null;
  setConversations: (items: ChatConversation[]) => void;
  setMessages: (conversationId: string, items: ChatMessageRecord[]) => void;
  setUnreadCount: (count: number) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clear: () => void;
};

export const useChatStore = create<ChatState>((set) => ({
  conversations: [],
  messagesByConversation: {},
  unreadCount: 0,
  isLoading: false,
  error: null,
  setConversations: (conversations) => set({ conversations, error: null }),
  setMessages: (conversationId, items) => set((state) => ({
    messagesByConversation: { ...state.messagesByConversation, [conversationId]: items },
    error: null,
  })),
  setUnreadCount: (unreadCount) => set({ unreadCount }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  clear: () => set({ conversations: [], messagesByConversation: {}, unreadCount: 0, isLoading: false, error: null }),
}));
