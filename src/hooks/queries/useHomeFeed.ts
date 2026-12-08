import { useQuery } from '@tanstack/react-query';

import { homeApi } from '@/api/home';

import { queryKeys } from './queryKeys';

export function useHomeFeed() {
  return useQuery({
    queryKey: queryKeys.home.feed(),
    queryFn: homeApi.getFeed,
  });
}
