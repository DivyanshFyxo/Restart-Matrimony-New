import Animated, { FadeIn } from 'react-native-reanimated';

import { EditProfileShell } from '@/components/editProfile';
import { CustomInput } from '@/components/ui/CustomInput';
import { SelectField } from '@/components/ui/SelectField';
import { useSystemArtifact } from '@/api/meta/hooks/useSystemArtifact';
import { useStepSave } from '@/hooks/useStepSave';
import { PROFILE_STEPS } from '@/schemas/editProfile';
import { useAppTheme } from '@/theme/useAppTheme';

const STEP_INDEX = PROFILE_STEPS.findIndex((s) => s.id === 'professional');
const TOTAL = PROFILE_STEPS.length;

export default function ProfessionalStep() {
  const { spacing } = useAppTheme();

  const educationOptions = useSystemArtifact('education');
  const employmentOptions = useSystemArtifact('employment-types');
  const incomeOptions = useSystemArtifact('annual-incomes');
  const cityOptions = useSystemArtifact('cities');
  const stateOptions = useSystemArtifact('states');
  const occupationOptions = useSystemArtifact('occupation');

  const { draft, errors, saving, setField, handleBack, handleCancel, handleSkip, handleSave } = useStepSave(
    'professional',
    (d) => ({
      education: d.education as string | undefined,
      employedIn: d.employedIn as string | undefined,
      occupation: d.occupation as string | undefined,
      annualIncome: d.annualIncome as string | undefined,
      workCity: d.workCity as string | undefined,
      workState: d.workState as string | undefined,
    }),
  );

  return (
    <EditProfileShell
      stepIndex={STEP_INDEX}
      totalSteps={TOTAL}
      icon="briefcase-outline"
      title="Education & Career"
      subtitle="Share your professional background."
      nextLabel="Save & Continue"
      nextLoading={saving}
      onBack={handleBack}
      onCancel={handleCancel}
      onSkip={handleSkip}
      onNext={() => void handleSave()}
    >
      <Animated.View entering={FadeIn.duration(220)} style={{ gap: spacing.lg }}>
        <SelectField
          label="Highest education"
          required
          value={draft.education as string ?? ''}
          options={educationOptions}
          onChange={(v) => setField('education', v as string)}
          icon="school-outline"
          error={errors.education}
        />

        <SelectField
          label="Employed in"
          value={draft.employedIn as string ?? ''}
          options={employmentOptions}
          onChange={(v) => setField('employedIn', v as string)}
          icon="business-outline"
          error={errors.employedIn}
        />

        <SelectField
          label="Occupation"
          value={draft.occupation as string ?? ''}
          options={occupationOptions}
          onChange={(value) => setField('occupation', value as string)}
          searchable
          error={errors.occupation}
          icon="briefcase-outline"
        />

        <SelectField
          label="Annual income"
          value={draft.annualIncome as string ?? ''}
          options={incomeOptions}
          onChange={(v) => setField('annualIncome', v as string)}
          icon="cash-outline"
          error={errors.annualIncome}
        />

        <CustomInput
          label="Work location"
          value={draft.workLocation as string ?? ''}
          onChangeText={(text) => setField('workLocation', text)}
          error={errors.workLocation}
          placeholder="Your work address or area"
          icon="location-outline"
          autoCapitalize="words"
        />

        <SelectField
          label="Work city"
          value={draft.workCity as string ?? ''}
          options={cityOptions}
          onChange={(v) => setField('workCity', v as string)}
          searchable
          icon="location-outline"
          error={errors.workCity}
        />

        <SelectField
          label="Work state"
          value={draft.workState as string ?? ''}
          options={stateOptions}
          onChange={(v) => setField('workState', v as string)}
          searchable
          icon="map-outline"
          error={errors.workState}
        />
      </Animated.View>
    </EditProfileShell>
  );
}
