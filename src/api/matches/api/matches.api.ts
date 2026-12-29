import { extractApiData } from '@/api/client/apiResponse';
import { apiClient } from '@/api/client/client';
import { API_ENDPOINTS } from '@/api/client/endpoints';
import type { MatchSuggestion, ProfileSummary } from '@/api/profile/api/profile.type';
import type { PaginatedResult } from '@/api/types/pagination.types';
import { placeName } from '@/utils/place';
import { matchFilterParams, type MatchFilters } from './matchFilters';
import type { PageParams } from './matches.type';

type RawRecord = Record<string, unknown>;

function asRecord(value: unknown): RawRecord {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as RawRecord : {};
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function profileFrom(value: unknown): ProfileSummary | null {
  const raw = asRecord(value);
  const id = raw.id ?? raw.userId ?? raw._id;
  if (id === undefined || id === null || String(id).length === 0) return null;
  const firstName = asString(raw.firstName) ?? '';
  const lastName = asString(raw.lastName) ?? '';
  const name = asString(raw.name) ?? ([firstName, lastName].filter(Boolean).join(' ') || 'Member');
  const photo = asString(raw.profilePhoto) ?? asString(raw.displayPicture) ?? asString(raw.avatar);
  const rawInterests = raw.interests;
  return {
    id: String(id),
    name,
    ...(typeof raw.age === 'number' ? { age: raw.age } : {}),
    ...(asString(raw.gender) ? { gender: asString(raw.gender) } : {}),
    ...(placeName(raw.city) ? { city: placeName(raw.city) } : {}),
    ...(placeName(raw.state) ? { state: placeName(raw.state) } : {}),
    ...(asString(raw.occupation) ?? asString(raw.profession) ? { occupation: asString(raw.occupation) ?? asString(raw.profession) } : {}),
    ...(photo ? { profilePhoto: photo } : {}),
    ...(asString(raw.bio) ?? asString(raw.aboutMe) ? { bio: asString(raw.bio) ?? asString(raw.aboutMe) } : {}),
    ...(Array.isArray(rawInterests) ? { interests: rawInterests.filter((item): item is string => typeof item === 'string') } : {}),
    ...(asString(raw.kycStatus) ? { kycStatus: asString(raw.kycStatus) as ProfileSummary['kycStatus'] } : {}),
    ...(typeof raw.matchPercent === 'number' ? { matchPercent: raw.matchPercent } : {}),
  };
}

function suggestionFrom(value: unknown): MatchSuggestion | null {
  const raw = asRecord(value);
  const profile = profileFrom(raw.profile ?? raw.user ?? raw);
  if (!profile) return null;
  const rawId = raw.id ?? raw.matchId ?? profile.id;
  return {
    id: String(rawId),
    profile,
    matchPercent: typeof raw.matchPercent === 'number'
      ? raw.matchPercent
      : typeof raw.matchScore === 'number' ? raw.matchScore : profile.matchPercent ?? 0,
    ...(Array.isArray(raw.commonInterests)
      ? { commonInterests: raw.commonInterests.filter((item): item is string => typeof item === 'string') }
      : {}),
    ...(asString(raw.createdAt) ? { createdAt: asString(raw.createdAt) } : {}),
  };
}

function listResponse(value: unknown, page: number, limit: number): PaginatedResult<MatchSuggestion> {
  const raw = asRecord(value);
  const nested = asRecord(raw.pagination);
  const candidates = Array.isArray(value)
    ? value
    : Array.isArray(raw.items) ? raw.items
      : Array.isArray(raw.matches) ? raw.matches
      : Array.isArray(raw.suggestions) ? raw.suggestions
      : [];
  const items = candidates.map(suggestionFrom).filter((item): item is MatchSuggestion => item !== null);
  const total = typeof nested.total === 'number' ? nested.total
    : typeof raw.total === 'number' ? raw.total : items.length;
  const totalPages = typeof nested.totalPages === 'number' ? nested.totalPages
    : typeof raw.totalPages === 'number' ? raw.totalPages : Math.ceil(total / limit);
  return {
    items,
    total,
    page: typeof nested.page === 'number' ? nested.page : typeof raw.page === 'number' ? raw.page : page,
    limit: typeof nested.limit === 'number' ? nested.limit : typeof raw.limit === 'number' ? raw.limit : limit,
    totalPages,
    hasNextPage: typeof raw.hasMore === 'boolean' ? raw.hasMore : page < totalPages,
    hasPreviousPage: page > 1,
  };
}

async function fetchMatches(path: string, params: PageParams, defaults: Required<PageParams>) {
  const page = params.page ?? defaults.page;
  const limit = params.limit ?? defaults.limit;
  const response = await apiClient.get<unknown>(path, { params: { page, limit } });
  return listResponse(extractApiData<unknown>(response.data), page, limit);
}

/** API wrappers for the authenticated `/user/matches/*` endpoints. */
export const matchesApi = {
  getMatches(params: PageParams = {}) {
    return fetchMatches(API_ENDPOINTS.MATCHES.BASE, params, { page: 1, limit: 20 });
  },

  /** Has no pages: a bigger `limit` returns the same people plus the next ones. */
  async getSuggestions({ limit = 20, filters }: { limit?: number; filters?: MatchFilters } = {}) {
    const response = await apiClient.get<unknown>(API_ENDPOINTS.MATCHES.SUGGESTIONS, {
      params: { limit, ...matchFilterParams(filters ?? {}) },
    });
    return listResponse(extractApiData<unknown>(response.data), 1, limit);
  },

  getBestMatches(params: PageParams = {}) {
    return fetchMatches(API_ENDPOINTS.MATCHES.BEST, params, { page: 1, limit: 10 });
  },

  getRestartMeterMatches(params: PageParams = {}) {
    return fetchMatches(API_ENDPOINTS.MATCHES.RESTART_METER, params, { page: 1, limit: 10 });
  },
};
