import { create } from 'zustand';

interface ChatbotStoreState {
  pendingChatbot: boolean;
  setPendingChatbot: (value: boolean) => void;
}

export const useChatbotStore = create<ChatbotStoreState>()((set) => ({
  pendingChatbot: false,
  setPendingChatbot: (value) => set({ pendingChatbot: value }),
}));
