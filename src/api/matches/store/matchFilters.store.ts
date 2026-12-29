import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { NO_MATCH_FILTERS, type MatchFilters } from '../api/matchFilters';

type MatchFiltersState = {
  filters: MatchFilters;
  setFilters: (filters: MatchFilters) => void;
  clear: () => void;
};

/** Version 1 kept religion and occupation as text ("Hindu,Muslim"), not as lists. */
function toList(value: unknown): string[] | undefined {
  const list = typeof value === 'string' ? value.split(',') : Array.isArray(value) ? value.map(String) : [];
  const items = list.map((item) => item.trim()).filter(Boolean);
  return items.length > 0 ? items : undefined;
}

/** Discover filters. Kept between visits, cleared when the account changes. */
export const useMatchFiltersStore = create<MatchFiltersState>()(
  persist(
    (set) => ({
      filters: NO_MATCH_FILTERS,
      setFilters: (filters) => set({ filters }),
      clear: () => set({ filters: NO_MATCH_FILTERS }),
    }),
    {
      name: 'match-filters',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ filters }) => ({ filters }),
      version: 2,
      migrate: (stored) => {
        const old = (stored as { filters?: Record<string, unknown> } | undefined)?.filters ?? {};
        return {
          filters: {
            maritalStatus: toList(old.maritalStatus),
            religion: toList(old.religion),
            occupation: toList(old.occupation),
          },
        };
      },
    },
  ),
);
