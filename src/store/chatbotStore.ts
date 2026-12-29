import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { aiChatApi } from '@/api/aiChat';

const SESSION_KEY = 'rm.chatbot.sessionId';
// '1' = chatbot pending/incomplete, '0' = completed
const PENDING_KEY = 'rm.chatbot.pending';

interface ChatbotStoreState {
  pendingChatbot: boolean;
  sessionId: string | null;
  isHydrated: boolean;
  /** Signing up opens Restart AI instead of Home. Not stored: only for this sign-in. */
  opensAfterSignIn: boolean;

  setPendingChatbot: (value: boolean) => void;
  setSessionId: (id: string | null) => void;
  setOpensAfterSignIn: (value: boolean) => void;
  hydrate: () => Promise<void>;
}

export const useChatbotStore = create<ChatbotStoreState>()((set) => ({
  pendingChatbot: false,
  sessionId: null,
  isHydrated: false,
  opensAfterSignIn: false,

  setOpensAfterSignIn: (value: boolean) => set({ opensAfterSignIn: value }),

  setPendingChatbot: (value: boolean) => {
    set({ pendingChatbot: value });
    void AsyncStorage.setItem(PENDING_KEY, value ? '1' : '0');
    if (!value) {
      void AsyncStorage.removeItem(SESSION_KEY);
    }
  },

  setSessionId: (id: string | null) => {
    set({ sessionId: id });
    if (id) {
      void AsyncStorage.setItem(SESSION_KEY, id);
    } else {
      void AsyncStorage.removeItem(SESSION_KEY);
    }
  },

  hydrate: async () => {
    try {
      const [storedSessionId, storedPending] = await Promise.all([
        AsyncStorage.getItem(SESSION_KEY),
        AsyncStorage.getItem(PENDING_KEY),
      ]);

      // Fast path: explicitly marked completed — skip API call
      if (storedPending === '0') {
        set({ sessionId: null, pendingChatbot: false, isHydrated: true });
        return;
      }

      // We have a stored session — verify it's still incomplete via API
      if (storedSessionId) {
        try {
          const result = await aiChatApi.nextQuestion(storedSessionId, 'english');
          if (result.completed) {
            void AsyncStorage.setItem(PENDING_KEY, '0');
            void AsyncStorage.removeItem(SESSION_KEY);
            set({ pendingChatbot: false, sessionId: null, isHydrated: true });
          } else {
            set({ pendingChatbot: true, sessionId: storedSessionId, isHydrated: true });
          }
        } catch {
          // Network error — trust the stored pending flag
          const isPending = storedPending === '1';
          set({ pendingChatbot: isPending, sessionId: storedSessionId, isHydrated: true });
        }
        return;
      }

      // Explicitly marked pending but no session yet — need a fresh chatbot session
      if (storedPending === '1') {
        set({ pendingChatbot: true, sessionId: null, isHydrated: true });
        return;
      }

      // No stored data at all — check progress API to handle users who signed up
      // before state persistence was added (migration fallback)
      try {
        const progress = await aiChatApi.getProgress();

        if (progress.percentage >= 100 || progress.answered >= progress.total) {
          // All questions answered — chatbot complete; cache this result
          void AsyncStorage.setItem(PENDING_KEY, '0');
          set({ pendingChatbot: false, sessionId: null, isHydrated: true });
          return;
        }

        if (progress.answered > 0) {
          // In progress — resume by getting the active session via hello()
          try {
            const hello = await aiChatApi.hello('english');
            void AsyncStorage.setItem(SESSION_KEY, hello.sessionId);
            void AsyncStorage.setItem(PENDING_KEY, '1');
            set({ pendingChatbot: true, sessionId: hello.sessionId, isHydrated: true });
          } catch {
            // Can't resume session — go to home; they can restart from profile
            set({ isHydrated: true });
          }
          return;
        }

        // answered === 0: chatbot not started
        set({ isHydrated: true });
      } catch {
        // 404 for new users who have never started the chatbot
        set({ isHydrated: true });
      }
    } catch {
      set({ isHydrated: true });
    }
  },
}));
