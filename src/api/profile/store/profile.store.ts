import { create } from 'zustand';

import type { MyProfileResponse } from '../api/profile.type';

interface ProfileStoreState {
  /** Server-synced profile data; null until first fetch succeeds. */
  profile: MyProfileResponse | null;
  isLoading: boolean;
  error: string | null;

  setProfile: (profile: MyProfileResponse) => void;
  updateProfile: (partial: Partial<MyProfileResponse>) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearProfile: () => void;
}

export const useProfileStore = create<ProfileStoreState>((set) => ({
  profile: null,
  isLoading: false,
  error: null,

  setProfile: (profile) => set({ profile, error: null }),

  updateProfile: (partial) =>
    set((state) => ({
      profile: state.profile ? { ...state.profile, ...partial } : null,
    })),

  setLoading: (isLoading) => set({ isLoading }),

  setError: (error) => set({ error }),

  clearProfile: () => set({ profile: null, isLoading: false, error: null }),
}));
