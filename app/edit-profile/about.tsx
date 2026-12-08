import Animated, { FadeIn } from 'react-native-reanimated';

import { EditProfileShell } from '@/components/editProfile';
import { TextArea } from '@/components/ui/TextArea';
import { useStepSave } from '@/hooks/useStepSave';
import { PROFILE_STEPS } from '@/schemas/editProfile';
import { useAppTheme } from '@/theme/useAppTheme';

const STEP_INDEX = PROFILE_STEPS.findIndex((s) => s.id === 'about');
const TOTAL = PROFILE_STEPS.length;

export default function AboutStep() {
  const { spacing } = useAppTheme();
  const { draft, errors, saving, setField, handleBack, handleCancel, handleSkip, handleSave } = useStepSave(
    'about',
    (d) => ({ about: d.about as string | undefined }),
  );

  return (
    <EditProfileShell
      stepIndex={STEP_INDEX}
      totalSteps={TOTAL}
      icon="chatbubble-outline"
      title="Your Story"
      subtitle="Go a little deeper — share what makes you, you."
      nextLabel="Save & Continue"
      nextLoading={saving}
      onBack={handleBack}
      onCancel={handleCancel}
      onSkip={handleSkip}
      onNext={() => void handleSave()}
    >
      <Animated.View entering={FadeIn.duration(220)} style={{ gap: spacing.lg }}>
        <TextArea
          label="Your story"
          required
          value={draft.about as string ?? ''}
          onChangeText={(text) => setField('about', text)}
          error={errors.about}
          placeholder="Tell us about yourself, your journey and what you're looking for..."
          minRows={5}
          maxRows={10}
          maxLength={600}
          showCount
        />
      </Animated.View>
    </EditProfileShell>
  );
}
