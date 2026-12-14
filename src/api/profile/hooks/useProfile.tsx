import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryOptions,
} from "@tanstack/react-query";

import { queryKeys } from "@/hooks/queries/queryKeys";
import { useAuthStore } from "@/store/authStore";
import { aiChatApi, type RestartMeterCompatibilityResult } from "@/api/aiChat";

import { profileFeatureApi } from "../api/profile.api";
import type {
  InteractionStats,
  InterestItem,
  MyProfileResponse,
  PaginatedResponse,
  ProfilePreferences,
  ProfileSummary,
  RestartMeterScore,
  UpdateProfilePayload,
} from "../api/profile.type";
import { useProfileStore } from "../store/profile.store";

// ─── Queries ──────────────────────────────────────────────────────────────────

export function useMyProfile(
  options?: Omit<
    UseQueryOptions<MyProfileResponse, Error>,
    "queryKey" | "queryFn"
  >,
) {
  const { setProfile, setLoading, setError } = useProfileStore();

  return useQuery<MyProfileResponse, Error>({
    queryKey: queryKeys.profile.me(),
    queryFn: async () => {
      const requestUserId = useAuthStore.getState().user?.id;
      setLoading(true);
      try {
        const data = await profileFeatureApi.getMyProfile();
        if (useAuthStore.getState().user?.id === requestUserId)
          setProfile(data);
        return data;
      } catch (err) {
        if (useAuthStore.getState().user?.id === requestUserId) {
          setError(
            err instanceof Error ? err.message : "Failed to load profile",
          );
        }
        throw err;
      } finally {
        if (useAuthStore.getState().user?.id === requestUserId)
          setLoading(false);
      }
    },
    staleTime: 1000 * 60 * 5, // 5 min
    ...options,
  });
}

export function useProfileById(id: string) {
  return useQuery<MyProfileResponse, Error>({
    queryKey: queryKeys.profile.byId(id),
    queryFn: () => profileFeatureApi.getProfileById(id),
    enabled: !!id,
    staleTime: 1000 * 60 * 10,
  });
}

export function usePreferences(
  options?: Omit<
    UseQueryOptions<ProfilePreferences, Error>,
    "queryKey" | "queryFn"
  >,
) {
  return useQuery<ProfilePreferences, Error>({
    queryKey: queryKeys.profile.preferences(),
    queryFn: () => profileFeatureApi.getPreferences(),
    staleTime: 1000 * 60 * 10,
    ...options,
  });
}

export function useSavedProfiles() {
  return useQuery<ProfileSummary[], Error>({
    queryKey: queryKeys.profiles.saved(),
    queryFn: () => profileFeatureApi.getSavedProfiles(),
    staleTime: 1000 * 60 * 5,
  });
}

export function useSentLikes(page = 1) {
  return useQuery<ProfileSummary[], Error>({
    queryKey: queryKeys.likes.sent(page),
    queryFn: () => profileFeatureApi.getSentLikes(page),
    staleTime: 1000 * 60 * 5,
  });
}

export function useInteractionStats() {
  return useQuery<InteractionStats, Error>({
    queryKey: queryKeys.interactions.stats(),
    queryFn: () => profileFeatureApi.getInteractionStats(),
    staleTime: 1000 * 60 * 2,
  });
}

export {
  useAllMatches,
  useBestMatches,
  useMatchSuggestions,
  useRestartMeterMatches,
} from "@/api/matches/hooks/useMatches";

export function useRestartMeter() {
  return useQuery<RestartMeterScore, Error>({
    queryKey: queryKeys.matches.restartMeter(),
    queryFn: async () => {
      const result = await aiChatApi.getAssessment();
      const computedLevel =
        result.percentage >= 70
          ? "high"
          : result.percentage >= 40
            ? "medium"
            : "low";
      return {
        score: result.percentage,
        level:
          (result.readinessLevel as "low" | "medium" | "high") ?? computedLevel,
        assessmentCompleted: true,
        breakdown: result.dimensions,
        summary: result.summary,
      };
    },
    staleTime: 1000 * 60 * 15,
    // New users get a 404 until they complete the assessment; retrying adds nothing.
    retry: false,
  });
}

export function useCompatibilityScore(userId?: string) {
  return useQuery<RestartMeterCompatibilityResult, Error>({
    queryKey: queryKeys.compatibility.byUser(userId ?? ""),
    queryFn: () => aiChatApi.getCompatibilityScore(userId ?? ""),
    enabled: Boolean(userId),
    staleTime: 1000 * 60 * 10,
    retry: 1,
  });
}

export function useSentInterests(page = 1) {
  return useQuery<PaginatedResponse<InterestItem>, Error>({
    queryKey: queryKeys.interests.sent(page),
    queryFn: () => profileFeatureApi.getSentInterests(page),
    staleTime: 1000 * 60 * 3,
  });
}

export function useReceivedInterests(page = 1, enabled = true, refreshOnMount = false) {
  return useQuery<PaginatedResponse<InterestItem>, Error>({
    queryKey: queryKeys.interests.received(page),
    queryFn: () => profileFeatureApi.getReceivedInterests(page),
    staleTime: 1000 * 60 * 3,
    enabled,
    ...(refreshOnMount ? { refetchOnMount: 'always' as const } : {}),
  });
}

// ─── Mutations ────────────────────────────────────────────────────────────────

export function useUpdateProfile() {
  const qc = useQueryClient();
  const { updateProfile } = useProfileStore();

  return useMutation<MyProfileResponse, Error, UpdateProfilePayload>({
    mutationFn: (payload) => profileFeatureApi.updateMyProfile(payload),
    onSuccess: (data) => {
      updateProfile(data);
      qc.setQueryData(queryKeys.profile.me(), data);
      void qc.invalidateQueries({ queryKey: queryKeys.profile.me() });
    },
  });
}

export function useUploadPhoto() {
  const qc = useQueryClient();

  return useMutation<
    { url: string; fileId?: string | number },
    Error,
    { uri: string; isProfilePhoto?: boolean }
  >({
    mutationFn: ({ uri }) => profileFeatureApi.uploadPhoto(uri),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.profile.me() });
    },
  });
}

export function useUpdatePreferences() {
  const qc = useQueryClient();

  return useMutation<ProfilePreferences, Error, Partial<ProfilePreferences>>({
    mutationFn: (payload) => profileFeatureApi.updatePreferences(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.profile.preferences() });
    },
  });
}

export function useSaveProfile() {
  const qc = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: (profileId) => profileFeatureApi.saveProfile(profileId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.profiles.favorites() });
    },
  });
}

export function useUnsaveProfile() {
  const qc = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: (profileId) => profileFeatureApi.unsaveProfile(profileId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.profiles.saved() });
    },
  });
}

export function useSendInterest() {
  const qc = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: (profileId) => profileFeatureApi.sendInterest(profileId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.interests.all });
    },
  });
}

export function useWithdrawInterest() {
  const qc = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: (interestId) => profileFeatureApi.withdrawInterest(interestId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.interests.all });
    },
  });
}

export function useRespondToInterest() {
  const qc = useQueryClient();

  return useMutation<
    void,
    Error,
    { interestId: string; action: "accept" | "reject" }
  >({
    mutationFn: ({ interestId, action }) =>
      profileFeatureApi.respondToInterest(interestId, action),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.interests.all });
      void qc.invalidateQueries({ queryKey: queryKeys.matches.all });
    },
  });
}
