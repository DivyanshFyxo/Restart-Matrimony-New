import type { MatchSuggestion } from '@/api/profile/api/profile.type';

export type PageParams = { page?: number; limit?: number };
export type MatchList = import('@/api/types/pagination.types').PaginatedResult<MatchSuggestion>;

