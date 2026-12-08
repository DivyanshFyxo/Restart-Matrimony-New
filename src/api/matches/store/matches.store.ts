import { create } from 'zustand';

import type { MatchSuggestion } from '@/api/profile/api/profile.type';

type MatchesState = {
  bestMatches: MatchSuggestion[];
  isLoading: boolean;
  error: string | null;
  setBestMatches: (matches: MatchSuggestion[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clear: () => void;
};

export const useMatchesStore = create<MatchesState>((set) => ({
  bestMatches: [],
  isLoading: false,
  error: null,
  setBestMatches: (bestMatches) => set({ bestMatches, error: null }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  clear: () => set({ bestMatches: [], isLoading: false, error: null }),
}));
