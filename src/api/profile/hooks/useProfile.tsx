import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryOptions,
} from "@tanstack/react-query";

import { queryKeys } from "@/hooks/queries/queryKeys";
import { useAuthStore } from "@/store/authStore";
import {
  aiChatApi,
  type AiQuestionsProgress,
  type RestartMeterCompatibilityResult,
} from "@/api/aiChat";

import { profileFeatureApi } from "../api/profile.api";
import type {
  InteractionStats,
  InterestItem,
  InterestStatusResponse,
  MyProfileResponse,
  PaginatedResponse,
  ProfilePreferences,
  ProfileSummary,
  RestartMeterScore,
  UpdatePreferencesPayload,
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
    // Relation state (saved / interest pending / connected) changes often —
    // a long cache serves stale `interestStatus` and re-enables Send Interest.
    staleTime: 0,
    refetchOnMount: 'always',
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
      const [assessment, progress] = await Promise.all([
        aiChatApi.getAssessment(),
        aiChatApi.getProgress(),
      ]);
      const computedLevel =
        assessment.percentage >= 70
          ? "high"
          : assessment.percentage >= 40
            ? "medium"
            : "low";
      return {
        score: assessment.percentage,
        level:
          (assessment.readinessLevel as "low" | "medium" | "high") ?? computedLevel,
        assessmentCompleted: progress.completed ?? assessment.percentage >= 100,
        breakdown: assessment.dimensions,
        summary: assessment.summary,
      };
    },
    staleTime: 1000 * 60 * 15,
    retry: false,
  });
}

/**
 * How far the signed-in user got in the assessment. Unlike `useRestartMeter`
 * this succeeds before the questionnaire is finished, which lets the UI say
 * "Retake" instead of "Start" once at least one question has been answered.
 */
export function useAssessmentProgress() {
  return useQuery<AiQuestionsProgress, Error>({
    queryKey: queryKeys.matches.assessmentProgress(),
    queryFn: () => aiChatApi.getProgress(),
    staleTime: 1000 * 60 * 2,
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

export function useSentInterests(page = 1, status?: string) {
  return useQuery<PaginatedResponse<InterestItem>, Error>({
    queryKey: [...queryKeys.interests.sent(page), status ?? 'all'],
    queryFn: () => profileFeatureApi.getSentInterests(page, 20, status),
    staleTime: 1000 * 60 * 3,
  });
}

export function useReceivedInterests(page = 1, enabled = true, refreshOnMount = false, status?: string) {
  return useQuery<PaginatedResponse<InterestItem>, Error>({
    queryKey: [...queryKeys.interests.received(page), status ?? 'all'],
    queryFn: () => profileFeatureApi.getReceivedInterests(page, 20, status),
    staleTime: 1000 * 60 * 3,
    enabled,
    ...(refreshOnMount ? { refetchOnMount: 'always' as const } : {}),
  });
}

export function useInterestStatus(userId: string) {
  return useQuery<InterestStatusResponse, Error>({
    queryKey: queryKeys.interests.status(userId),
    queryFn: () => profileFeatureApi.getInterestStatus(userId),
    enabled: !!userId,
    staleTime: 1000 * 60 * 2,
    retry: false,
  });
}

// ─── Mutations ────────────────────────────────────────────────────────────────

export function useUpdateProfile() {
  const qc = useQueryClient();
  const { updateProfile } = useProfileStore();

  return useMutation<MyProfileResponse, Error, UpdateProfilePayload>({
    mutationFn: (payload) => profileFeatureApi.updateMyProfile(payload),
    onSuccess: (data, payload) => {
      // The PATCH response can omit fields (photos, completion…): merge it over
      // the cached profile instead of replacing it.
      const previous = qc.getQueryData<MyProfileResponse>(queryKeys.profile.me());
      const defined = Object.fromEntries(
        Object.entries(data).filter(([, value]) => value !== undefined),
      ) as MyProfileResponse;
      const merged = { ...previous, ...defined } as MyProfileResponse;
      // A new state clears the city and pincode on the server, so an empty
      // location field here is a real value, not an omitted one.
      if ("stateId" in payload || "cityId" in payload || "pincodeId" in payload) {
        merged.state = data.state;
        merged.stateId = data.stateId;
        merged.city = data.city;
        merged.cityId = data.cityId;
        merged.pincode = data.pincode;
        merged.pincodeId = data.pincodeId;
      }

      updateProfile(merged);
      qc.setQueryData(queryKeys.profile.me(), merged);
      void qc.invalidateQueries({ queryKey: queryKeys.profile.me() });
      // Home shows profile completion too.
      void qc.invalidateQueries({ queryKey: queryKeys.home.feed() });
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

  return useMutation<ProfilePreferences, Error, UpdatePreferencesPayload>({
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
    onSuccess: (_, profileId) => {
      void qc.invalidateQueries({ queryKey: queryKeys.interests.all });
      // Refresh the viewed profile so interestStatus reflects the sent state,
      // which prevents the button re-enabling after navigating away and back.
      void qc.invalidateQueries({ queryKey: queryKeys.profile.byId(profileId) });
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
