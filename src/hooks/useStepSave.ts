import { useCallback, useEffect, useRef, useState } from 'react';
import { router } from 'expo-router';

import { useMyProfile, useUpdateProfile } from '@/api/profile/hooks/useProfile';
import type { UpdateProfilePayload } from '@/api/profile/api/profile.type';
import {
  INITIAL_DRAFT,
  PROFILE_STEPS,
  type EditProfileDraft,
  type EditProfileErrors,
  type EditProfileValue,
  type ProfileStep,
} from '@/schemas/editProfile';
import { useProfileStore } from '@/store/profileStore';
import { profileToDraft } from '@/utils/profileDraft';
import { successNotificationHaptic } from '@/utils/haptic';
import { notify } from '@/utils/notify';

export type PayloadBuilder = (draft: EditProfileDraft) => UpdateProfilePayload;

function validateStep(step: ProfileStep, draft: EditProfileDraft): EditProfileErrors {
  const errors: EditProfileErrors = {};
  for (const field of step.fields) {
    if (!field.required || field.type === 'note') continue;
    const value = draft[field.key];
    if (Array.isArray(value)) {
      const min = field.type === 'multi' ? (field.minSelections ?? 1) : 1;
      if (value.length < min) errors[field.key] = `Select at least ${min}`;
    } else if (typeof value !== 'string' || !value.trim()) {
      errors[field.key] = `${field.label} is required`;
    }
  }
  return errors;
}

const STEP_IDS = PROFILE_STEPS.map((s) => s.id);

/**
 * Shared state + save logic for every edit-profile step screen.
 * Each step calls this once, passing its stepId and a function that
 * maps the flat draft to the backend PATCH payload.
 */
export function useStepSave(stepId: string, buildPayload: PayloadBuilder) {
  const savedDraft = useProfileStore((s) => s.savedDraft);
  const saveDraft = useProfileStore((s) => s.saveDraft);
  const updateProfile = useUpdateProfile();
  const { data: myProfile } = useMyProfile();

  const step = PROFILE_STEPS.find((s) => s.id === stepId);
  const stepIndex = STEP_IDS.indexOf(stepId);
  const nextId = STEP_IDS[stepIndex + 1];

  const [draft, setDraftState] = useState<EditProfileDraft>(() => ({
    ...INITIAL_DRAFT,
    ...(savedDraft ?? {}),
  }));
  const [errors, setErrors] = useState<EditProfileErrors>({});
  const hasHydratedFromProfileRef = useRef(false);
  const touchedKeysRef = useRef<Set<string>>(new Set());

  // The server is the source of truth. Replace persisted draft values with the
  // current profile, while preserving fields the user has already changed here.
  useEffect(() => {
    if (!myProfile || hasHydratedFromProfileRef.current) return;

    const profileDraft = profileToDraft(myProfile);
    setDraftState((prev) => {
      let changed = false;
      const next: EditProfileDraft = { ...prev };

      for (const [key, value] of Object.entries(profileDraft)) {
        if (touchedKeysRef.current.has(key)) continue;

        next[key] = value as EditProfileValue;
        if (next[key] !== prev[key]) changed = true;
      }

      return changed ? next : prev;
    });

    hasHydratedFromProfileRef.current = true;
  }, [myProfile]);

  const setField = useCallback((key: string, value: EditProfileValue) => {
    touchedKeysRef.current.add(key);
    setDraftState((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  const handleBack = useCallback(() => {
    router.back();
  }, []);

  const handleCancel = useCallback(() => {
    router.back();
  }, []);

  const handleSkip = useCallback(() => {
    if (nextId) router.push(`/edit-profile/${nextId}` as never);
    else router.back();
  }, [nextId]);

  const handleSave = useCallback(async () => {
    if (!step) return;
    const stepErrors = validateStep(step, draft);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      notify('Almost there', 'Please complete the highlighted fields.');
      return;
    }
    setErrors({});

    try {
      await updateProfile.mutateAsync(buildPayload(draft));
      saveDraft(draft);
      successNotificationHaptic();
    } catch (error) {
      notify('Could not save profile', error instanceof Error ? error.message : 'Please try again.');
      return;
    }

    if (nextId) {
      router.push(`/edit-profile/${nextId}` as never);
    } else {
      router.back();
    }
  }, [buildPayload, draft, nextId, saveDraft, step, updateProfile]);

  return {
    draft,
    errors,
    saving: updateProfile.isPending,
    stepIndex,
    setField,
    handleBack,
    handleCancel,
    handleSkip,
    handleSave,
  };
}
