import Animated, { FadeIn } from 'react-native-reanimated';
import { View } from 'react-native';
import { ChoiceChips } from '@/components/auth/ChoiceChips';

import { EditProfileShell } from '@/components/editProfile';
import { CustomInput } from '@/components/ui/CustomInput';
import { SelectField } from '@/components/ui/SelectField';
import { AppText } from '@/components/ui/AppText';
import { useSystemArtifact } from '@/api/meta/hooks/useSystemArtifact';
import { useStepSave } from '@/hooks/useStepSave';
import { PROFILE_STEPS, YES_NO } from '@/schemas/editProfile';
import { useAppTheme } from '@/theme/useAppTheme';

const STEP_INDEX = PROFILE_STEPS.findIndex((s) => s.id === 'demographics');
const TOTAL = PROFILE_STEPS.length;

export default function DemographicsStep() {
  const { spacing } = useAppTheme();

  const maritalOptions = useSystemArtifact('marital-statuses');
  const starSignOptions = useSystemArtifact('star-signs');
  const heightOptions = useSystemArtifact('height');

  const { draft, errors, saving, setField, handleBack, handleCancel, handleSkip, handleSave } = useStepSave(
    'demographics',
    (d) => ({
      height: d.height as string | undefined,
      maritalStatus: d.relationship as string | undefined,
      drinkingSmoking: d.drinkingSmoking as string | undefined,
      language: Array.isArray(d.language) ? (d.language as string[]) : undefined,
      starSign: d.starSign as string | undefined,
      pets: d.pets as string | undefined,
    }),
  );

  return (
    <EditProfileShell
      stepIndex={STEP_INDEX}
      totalSteps={TOTAL}
      icon="people-outline"
      title="Your Demographic Details"
      subtitle="Share a little about your lifestyle and background."
      nextLabel="Save & Continue"
      nextLoading={saving}
      onBack={handleBack}
      onCancel={handleCancel}
      onSkip={handleSkip}
      onNext={() => void handleSave()}
    >
      <Animated.View entering={FadeIn.duration(220)} style={{ gap: spacing.lg }}>
        <SelectField
          label="Height"
          value={draft.height as string ?? ''}
          options={heightOptions}
          onChange={(value) => setField('height', value as string)}
          searchable
          error={errors.height}
          icon="resize-outline"
        />

        <SelectField
          label="Relationship status"
          value={draft.relationship as string ?? ''}
          options={maritalOptions}
          onChange={(v) => setField('relationship', v as string)}
          icon="heart-outline"
          error={errors.relationship}
        />

        <View style={{ gap: spacing.sm }}>
          <AppText variant="bodyMedium">Do you have children?</AppText>
          <ChoiceChips options={YES_NO} value={draft.kids as string} onChange={(v) => setField('kids', v)} accessibilityLabel="Do you have children" />
          {errors.kids ? <AppText variant="caption" color="danger">{errors.kids}</AppText> : null}
        </View>

        <View style={{ gap: spacing.sm }}>
          <AppText variant="bodyMedium">Drinking & smoking</AppText>
          <ChoiceChips options={YES_NO} value={draft.drinkingSmoking as string} onChange={(v) => setField('drinkingSmoking', v)} accessibilityLabel="Drinking and smoking" />
          {errors.drinkingSmoking ? <AppText variant="caption" color="danger">{errors.drinkingSmoking}</AppText> : null}
        </View>

        <CustomInput
          label="Mother tongue"
          value={Array.isArray(draft.language) ? (draft.language as string[]).join(', ') : ''}
          onChangeText={(v) => setField('language', v.split(',').map((item) => item.trim()).filter(Boolean))}
          placeholder="Enter your mother tongue"
          icon="language-outline"
          error={errors.language as string | undefined}
        />

        <SelectField
          label="Star sign"
          value={draft.starSign as string ?? ''}
          options={starSignOptions}
          onChange={(v) => setField('starSign', v as string)}
          searchable
          icon="star-outline"
          error={errors.starSign}
        />

        <View style={{ gap: spacing.sm }}>
          <AppText variant="bodyMedium">Do you have pets?</AppText>
          <ChoiceChips options={YES_NO} value={draft.pets as string} onChange={(v) => setField('pets', v)} accessibilityLabel="Do you have pets" />
          {errors.pets ? <AppText variant="caption" color="danger">{errors.pets}</AppText> : null}
        </View>
      </Animated.View>
    </EditProfileShell>
  );
}
