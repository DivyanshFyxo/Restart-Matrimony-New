import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { homeApi } from '@/api/home';
import type { HomeFeed, ProfileSummary } from '@/schemas/home';

import { queryKeys } from './queryKeys';

export function useFavorites() {
  return useQuery({
    queryKey: queryKeys.profiles.favorites(),
    queryFn: homeApi.getFavorites,
  });
}

type ToggleVars = { profile: ProfileSummary; favorite: boolean };
type Snapshot = { feed?: HomeFeed; favorites?: ProfileSummary[] };

const setFlag = (list: ProfileSummary[], id: string, favorite: boolean) =>
  list.map((p) => (p.id === id ? { ...p, isFavorite: favorite } : p));

/** Optimistically flips the heart everywhere (home feed + favourites list) and rolls back on failure. */
export function useToggleFavorite() {
  const qc = useQueryClient();

  return useMutation<void, Error, ToggleVars, Snapshot>({
    mutationFn: ({ profile, favorite }) => homeApi.setFavorite(profile.id, favorite),

    onMutate: async ({ profile, favorite }) => {
      await Promise.all([
        qc.cancelQueries({ queryKey: queryKeys.home.feed() }),
        qc.cancelQueries({ queryKey: queryKeys.profiles.favorites() }),
      ]);
      const snapshot: Snapshot = {
        feed: qc.getQueryData<HomeFeed>(queryKeys.home.feed()),
        favorites: qc.getQueryData<ProfileSummary[]>(queryKeys.profiles.favorites()),
      };

      qc.setQueryData<HomeFeed>(queryKeys.home.feed(), (feed) =>
        feed
          ? {
              ...feed,
              matches: setFlag(feed.matches, profile.id, favorite),
              recentInteractions: setFlag(feed.recentInteractions, profile.id, favorite),
            }
          : feed,
      );
      qc.setQueryData<ProfileSummary[]>(queryKeys.profiles.favorites(), (list) => {
        if (!list) return list;
        return favorite
          ? [{ ...profile, isFavorite: true }, ...list.filter((p) => p.id !== profile.id)]
          : list.filter((p) => p.id !== profile.id);
      });
      return snapshot;
    },

    onError: (_error, _vars, snapshot) => {
      if (!snapshot) return;
      qc.setQueryData(queryKeys.home.feed(), snapshot.feed);
      qc.setQueryData(queryKeys.profiles.favorites(), snapshot.favorites);
    },

    onSettled: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.profiles.favorites() });
    },
  });
}
