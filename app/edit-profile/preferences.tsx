import { useCallback, useEffect, useMemo, useRef } from 'react';
import { router } from 'expo-router';
import Animated, { FadeIn } from 'react-native-reanimated';

import { EditProfileShell } from '@/components/editProfile';
import { SelectField } from '@/components/ui/SelectField';
import { Input } from '@/components/ui/Input';
import { usePreferences, useUpdatePreferences } from '@/api/profile/hooks/useProfile';
import { useSystemArtifact } from '@/api/meta/hooks/useSystemArtifact';
import { PROFILE_STEPS, INITIAL_DRAFT } from '@/schemas/editProfile';
import type { EditProfileDraft, EditProfileValue } from '@/schemas/editProfile';
import { useProfileStore } from '@/store/profileStore';
import { useAppTheme } from '@/theme/useAppTheme';
import { successNotificationHaptic } from '@/utils/haptic';
import { notify } from '@/utils/notify';

const STEP_INDEX = PROFILE_STEPS.findIndex((s) => s.id === 'preferences');
const TOTAL = PROFILE_STEPS.length;

const ANY_OPTION = { label: 'Any', value: 'Any' };

function buildPreferencesPayload(d: EditProfileDraft) {
  const ageFrom = typeof d.prefAgeFrom === 'string' ? Number(d.prefAgeFrom) : undefined;
  const ageTo = typeof d.prefAgeTo === 'string' ? Number(d.prefAgeTo) : undefined;
  return {
    ageMin: ageFrom && Number.isFinite(ageFrom) ? ageFrom : undefined,
    ageMax: ageTo && Number.isFinite(ageTo) ? ageTo : undefined,
    city: d.prefCity ? d.prefCity as string : undefined,
    employedIn: d.prefEmployedIn ? [d.prefEmployedIn as string] : undefined,
    maritalStatus: d.prefMaritalStatus ? [d.prefMaritalStatus as string] : undefined,
  };
}

export default function PreferencesStep() {
  const { spacing } = useAppTheme();
  const savedDraft = useProfileStore((s) => s.savedDraft);
  const saveDraft = useProfileStore((s) => s.saveDraft);
  const updatePreferences = useUpdatePreferences();
  const { data: preferences } = usePreferences();
  const hydratedRef = useRef(false);

  const cityOptions = useSystemArtifact('cities');
  const employmentOptions = useSystemArtifact('employment-types');
  const maritalOptions = useSystemArtifact('marital-statuses');

  const draft = useMemo(() => ({ ...(savedDraft ?? INITIAL_DRAFT) }), [savedDraft]);

  useEffect(() => {
    if (!preferences || hydratedRef.current) return;
    const base = { ...(savedDraft ?? INITIAL_DRAFT) };
    let changed = false;
    const setIfEmpty = (key: keyof EditProfileDraft, value: string) => {
      if (!base[key] && value) {
        base[key] = value;
        changed = true;
      }
    };

    setIfEmpty('prefAgeFrom', preferences.ageMin ? String(preferences.ageMin) : '');
    setIfEmpty('prefAgeTo', preferences.ageMax ? String(preferences.ageMax) : '');
    setIfEmpty('prefCity', preferences.city ?? '');
    setIfEmpty('prefEmployedIn', preferences.employedIn?.[0] ?? '');
    setIfEmpty('prefMaritalStatus', preferences.maritalStatus?.[0] ?? '');

    if (changed) saveDraft(base);
    hydratedRef.current = true;
  }, [preferences, saveDraft, savedDraft]);

  const setField = useCallback(
    (key: string, value: EditProfileValue) => {
      saveDraft({ ...(savedDraft ?? INITIAL_DRAFT), [key]: value });
    },
    [savedDraft, saveDraft],
  );

  const handleSave = useCallback(async () => {
    try {
      await updatePreferences.mutateAsync(buildPreferencesPayload(draft));
      saveDraft(draft);
      successNotificationHaptic();
    } catch (error) {
      notify('Could not save preferences', error instanceof Error ? error.message : 'Please try again.');
      return;
    }
    router.push('/edit-profile/review');
  }, [draft, saveDraft, updatePreferences]);

  return (
    <EditProfileShell
      stepIndex={STEP_INDEX}
      totalSteps={TOTAL}
      icon="options-outline"
      title="Partner Preferences"
      subtitle="Help us narrow down the people you meet."
      nextLabel="Save & Continue"
      nextLoading={updatePreferences.isPending}
      onBack={() => router.back()}
      onCancel={() => router.back()}
      onSkip={() => router.push('/edit-profile/review')}
      onNext={() => void handleSave()}
    >
      <Animated.View entering={FadeIn.duration(220)} style={{ gap: spacing.lg }}>
        <Input label="Preferred age from" value={draft.prefAgeFrom as string ?? ''} onChangeText={(v) => setField('prefAgeFrom', v.replace(/\D/g, '').slice(0, 2))} keyboardType="numeric" maxLength={2} placeholder="Minimum age" />

        <Input label="Preferred age to" value={draft.prefAgeTo as string ?? ''} onChangeText={(v) => setField('prefAgeTo', v.replace(/\D/g, '').slice(0, 2))} keyboardType="numeric" maxLength={2} placeholder="Maximum age" />

        <SelectField
          label="Preferred city"
          value={draft.prefCity as string ?? ''}
          options={cityOptions}
          onChange={(v) => setField('prefCity', v as string)}
          searchable
          icon="location-outline"
        />

        <SelectField
          label="Preferred employment"
          value={draft.prefEmployedIn as string ?? ''}
          options={employmentOptions}
          onChange={(v) => setField('prefEmployedIn', v as string)}
          searchable
          icon="briefcase-outline"
        />

        <SelectField
          label="Preferred marital status"
          value={draft.prefMaritalStatus as string ?? ''}
          options={[ANY_OPTION, ...maritalOptions]}
          onChange={(v) => setField('prefMaritalStatus', v as string)}
          icon="heart-outline"
        />
      </Animated.View>
    </EditProfileShell>
  );
}
