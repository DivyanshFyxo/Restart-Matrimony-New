import Animated, { FadeIn } from 'react-native-reanimated';
import { View } from 'react-native';

import { EditProfileShell } from '@/components/editProfile';
import { CustomInput } from '@/components/ui/CustomInput';
import { SelectField } from '@/components/ui/SelectField';
import { AppText } from '@/components/ui/AppText';
import { ChoiceChips } from '@/components/auth/ChoiceChips';
import { useDropdownGroup } from '@/api/dropdown/useDropdown';
import { useSystemArtifact } from '@/api/meta/hooks/useSystemArtifact';
import { useStepSave } from '@/hooks/useStepSave';
import { PROFILE_STEPS, YES_NO, YES_NO_DK } from '@/schemas/editProfile';
import { useAppTheme } from '@/theme/useAppTheme';

const STEP_INDEX = PROFILE_STEPS.findIndex((s) => s.id === 'religion');
const TOTAL = PROFILE_STEPS.length;

export default function ReligionStep() {
  const { spacing } = useAppTheme();

  const religionOptions = useSystemArtifact('religions');
  const casteGroups = useDropdownGroup('caste');

  const { draft, errors, saving, setField, handleBack, handleCancel, handleSkip, handleSave } = useStepSave(
    'religion',
    (d) => ({
      religion: d.religion as string | undefined,
      caste: d.caste as string | undefined,
      subCaste: d.subCaste as string | undefined,
      dosham: d.dosham as string | undefined,
    }),
  );
  const casteOptions = casteGroups[(draft.religion as string) ?? ''] ?? [];

  return (
    <EditProfileShell
      stepIndex={STEP_INDEX}
      totalSteps={TOTAL}
      icon="moon-outline"
      title="Religion & Background"
      subtitle="Share your religious background and community details."
      nextLabel="Save & Continue"
      nextLoading={saving}
      onBack={handleBack}
      onCancel={handleCancel}
      onSkip={handleSkip}
      onNext={() => void handleSave()}
    >
      <Animated.View entering={FadeIn.duration(220)} style={{ gap: spacing.lg }}>
        <SelectField
          label="Religion"
          required
          value={draft.religion as string ?? ''}
          options={religionOptions}
          onChange={(v) => setField('religion', v as string)}
          searchable
          icon="moon-outline"
          error={errors.religion}
        />

        <View style={{ gap: spacing.sm }}>
          <AppText variant="bodyMedium">Open to a different caste?</AppText>
          <ChoiceChips options={YES_NO} value={draft.otherCaste as string} onChange={(v) => setField('otherCaste', v)} accessibilityLabel="Open to a different caste" />
          {errors.otherCaste ? <AppText variant="caption" color="danger">{errors.otherCaste}</AppText> : null}
        </View>

        {casteOptions.length ? (
          <SelectField label="Caste" value={draft.caste as string ?? ''} options={casteOptions} onChange={(value) => setField('caste', value as string)} searchable error={errors.caste} icon="people-circle-outline" />
        ) : (
          <CustomInput label="Caste" value={draft.caste as string ?? ''} onChangeText={(text) => setField('caste', text)} error={errors.caste} placeholder="Your caste" icon="people-circle-outline" />
        )}

        <CustomInput
          label="Sub caste"
          value={draft.subCaste as string ?? ''}
          onChangeText={(text) => setField('subCaste', text)}
          error={errors.subCaste}
          placeholder="Your sub caste"
          icon="people-circle-outline"
        />

        <SelectField
          label="Dosham"
          value={draft.dosham as string ?? ''}
          options={YES_NO_DK}
          onChange={(v) => setField('dosham', v as string)}
          icon="star-outline"
          error={errors.dosham}
        />
      </Animated.View>
    </EditProfileShell>
  );
}
