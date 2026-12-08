import { useQuery } from '@tanstack/react-query';

import { useAuthStore } from '@/store/authStore';
import { queryKeys } from '@/hooks/queries/queryKeys';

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

export function useMatchSuggestions(page = 1, limit = 20) {
  const userId = useAuthStore((state) => state.user?.id ?? 'anonymous');
  const setMatches = useMatchesStore((state) => state.setBestMatches);
  const setLoading = useMatchesStore((state) => state.setLoading);
  const setError = useMatchesStore((state) => state.setError);

  return useQuery({
    queryKey: [...queryKeys.matches.suggestions(page), limit, userId],
    queryFn: async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await matchesApi.getSuggestions({ page, limit });
        if (useAuthStore.getState().user?.id === userId) setMatches(response.items);
        return {
          items: response.items,
          total: response.total ?? response.items.length,
          page: response.page ?? page,
          limit: response.limit ?? limit,
          hasMore: response.hasNextPage ?? false,
        };
      } catch (error) {
        if (useAuthStore.getState().user?.id === userId) {
          setError(error instanceof Error ? error.message : 'Could not load suggestions');
        }
        throw error;
      } finally {
        if (useAuthStore.getState().user?.id === userId) setLoading(false);
      }
    },
    staleTime: 1000 * 60 * 5,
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
