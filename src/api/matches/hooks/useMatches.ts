import { useQuery } from '@tanstack/react-query';

import { useAuthStore } from '@/store/authStore';
import { queryKeys } from '@/hooks/queries/queryKeys';

import { NO_MATCH_FILTERS, type MatchFilters } from '../api/matchFilters';
import { matchesApi } from '../api/matches.api';
import { useMatchesStore } from '../store/matches.store';

export function useBestMatches() {
  const userId = useAuthStore((state) => state.user?.id ?? 'anonymous');
  const setMatches = useMatchesStore((state) => state.setBestMatches);
  const setLoading = useMatchesStore((state) => state.setLoading);
  const setError = useMatchesStore((state) => state.setError);

  return useQuery({
    queryKey: [...queryKeys.matches.best(), userId],
    queryFn: async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await matchesApi.getBestMatches({ page: 1, limit: 10 });
        if (useAuthStore.getState().user?.id === userId) setMatches(response.items);
        return response.items;
      } catch (error) {
        if (useAuthStore.getState().user?.id === userId) {
          setError(error instanceof Error ? error.message : 'Could not load matches');
        }
        throw error;
      } finally {
        if (useAuthStore.getState().user?.id === userId) setLoading(false);
      }
    },
    staleTime: 1000 * 60 * 5,
  });
}

/** The API never returns more than this, whatever limit is asked for. */
export const MAX_SUGGESTIONS = 50;

export function useMatchSuggestions(filters: MatchFilters = NO_MATCH_FILTERS, limit = 20) {
  const userId = useAuthStore((state) => state.user?.id ?? 'anonymous');

  return useQuery({
    queryKey: [...queryKeys.matches.suggestions(), userId, filters, limit] as const,
    queryFn: async () => {
      const { items } = await matchesApi.getSuggestions({ limit, filters });
      // The API sends no total: a full answer means there may be more.
      return { items, hasMore: items.length >= limit && limit < MAX_SUGGESTIONS };
    },
    staleTime: 1000 * 60 * 5,
    // Keep the current people while more load, but never those of other filters.
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey.at(-2) === filters ? previous : undefined,
  });
}

export function useAllMatches(page = 1, limit = 20) {
  const userId = useAuthStore((state) => state.user?.id ?? 'anonymous');
  return useQuery({
    queryKey: [...queryKeys.matches.list(page), limit, userId],
    queryFn: () => matchesApi.getMatches({ page, limit }),
    staleTime: 1000 * 60 * 5,
  });
}

export function useRestartMeterMatches(page = 1, limit = 10) {
  const userId = useAuthStore((state) => state.user?.id ?? 'anonymous');
  return useQuery({
    queryKey: [...queryKeys.matches.all, 'restart-meter-list', page, limit, userId],
    queryFn: () => matchesApi.getRestartMeterMatches({ page, limit }),
    staleTime: 1000 * 60 * 5,
  });
}
