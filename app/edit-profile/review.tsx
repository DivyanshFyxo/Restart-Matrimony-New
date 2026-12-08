import { router } from 'expo-router';
import { useState } from 'react';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useQueryClient } from '@tanstack/react-query';

import { EditProfileShell, ReviewStep } from '@/components/editProfile';
import { PROFILE_STEPS, INITIAL_DRAFT } from '@/schemas/editProfile';
import { useProfileStore } from '@/store/profileStore';
import { queryKeys } from '@/hooks/queries/queryKeys';

const STEP = PROFILE_STEPS.find((s) => s.id === 'review')!;
const STEP_INDEX = PROFILE_STEPS.findIndex((s) => s.id === 'review');
const TOTAL = PROFILE_STEPS.length;

const STEP_IDS = PROFILE_STEPS.map((s) => s.id);

export default function ReviewStepScreen() {
  const [finishing, setFinishing] = useState(false);
  const queryClient = useQueryClient();
  const clearDraft = useProfileStore((s) => s.clearDraft);
  const savedDraft = useProfileStore((s) => s.savedDraft);
  const draft = savedDraft ?? INITIAL_DRAFT;

  const finishProfile = async () => {
    setFinishing(true);
    clearDraft();
    await queryClient.invalidateQueries({ queryKey: queryKeys.profile.me() });
    router.replace('/(tabs)/profile');
  };

  return (
    <EditProfileShell
      stepIndex={STEP_INDEX}
      totalSteps={TOTAL}
      icon={STEP.icon}
      title={STEP.title}
      subtitle={STEP.subtitle}
      nextLabel="Done"
      nextLoading={finishing}
      onBack={() => router.back()}
      onCancel={() => router.back()}
      onNext={() => void finishProfile()}
    >
      <Animated.View entering={FadeIn.duration(220)}>
        <ReviewStep
          steps={PROFILE_STEPS.filter((s) => s.id !== 'review')}
          draft={draft}
          onEditStep={(index) => {
            const stepId = STEP_IDS[index];
            if (stepId) router.push(`/edit-profile/${stepId}` as never);
          }}
        />
      </Animated.View>
    </EditProfileShell>
  );
}
