import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { EditProfileDraft } from '@/schemas/editProfile';

type ProfileState = {
  savedDraft: EditProfileDraft | null;
  savedAt: string | null;
  saveDraft: (draft: EditProfileDraft) => void;
  clearDraft: () => void;
};

/**
 * Locally persisted profile edits. AsyncStorage holds image *URIs*, not base64,
 * so it stays small. Swap `saveDraft` for an API mutation when a backend exists.
 */
export const useProfileStore = create<ProfileState>()(
  persist(
    (set) => ({
      savedDraft: null,
      savedAt: null,
      saveDraft: (draft) => set({ savedDraft: draft, savedAt: new Date().toISOString() }),
      clearDraft: () => set({ savedDraft: null, savedAt: null }),
    }),
    {
      name: 'rm.edit-profile',
      storage: createJSONStorage(() => AsyncStorage),
      version: 1,
    },
  ),
);
