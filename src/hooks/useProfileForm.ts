import { useState } from "react";

import type { MyProfileResponse } from "@/api/profile/api/profile.type";
import { useMyProfile, useUpdateProfile } from "@/api/profile/hooks/useProfile";
import { useStepForm } from "@/hooks/useStepForm";
import { successNotificationHaptic } from "@/utils/haptic";
import { notify } from "@/utils/notify";
import {
  EMPTY_PROFILE_FORM,
  GROUP_FIELDS,
  toFormValues,
  toPayload,
  validateFields,
  type FormGroupId,
  type ProfileField,
  type ProfileFormErrors,
  type ProfileFormValues,
} from "@/utils/profileForm";

const fieldsOf = (groups: readonly FormGroupId[]): ProfileField[] =>
  groups.flatMap((group) => [...GROUP_FIELDS[group]]);

/** Form state for the profile cards. Only the given cards are checked and saved. */
export function useProfileForm() {
  const { data: profile } = useMyProfile();
  const updateProfile = useUpdateProfile();
  const { form, hydrated, patch, dirtyKeys, markSaved } =
    useStepForm<ProfileFormValues>(EMPTY_PROFILE_FORM, profile, (source) =>
      toFormValues(source as MyProfileResponse),
    );
  const [errors, setErrors] = useState<ProfileFormErrors>({});

  /** Change one or more fields; their errors clear straight away. */
  const change = (changes: Partial<ProfileFormValues>) => {
    patch(changes);
    setErrors((prev) => {
      const rest = { ...prev };
      for (const key of Object.keys(changes)) delete rest[key as ProfileField];
      return rest;
    });
  };

  const isDirty = (groups: readonly FormGroupId[]) =>
    dirtyKeys(fieldsOf(groups)).length > 0;

  /** Saves what changed in these cards. Resolves false if it could not be saved. */
  const save = async (groups: readonly FormGroupId[]): Promise<boolean> => {
    const fields = fieldsOf(groups);
    const found = validateFields(form, fields);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      notify("Almost there", "Please check the highlighted fields.");
      return false;
    }

    const changed = dirtyKeys(fields);
    const payload = toPayload(form, changed);
    if (Object.keys(payload).length === 0) return true;

    try {
      await updateProfile.mutateAsync(payload);
    } catch (error) {
      notify(
        "Could not save profile",
        error instanceof Error ? error.message : "Please try again.",
      );
      return false;
    }
    markSaved(changed);
    successNotificationHaptic();
    return true;
  };

  return {
    profile,
    form,
    errors,
    change,
    save,
    isDirty,
    hydrated,
    saving: updateProfile.isPending,
  };
}

export type ProfileFormState = ReturnType<typeof useProfileForm>;
