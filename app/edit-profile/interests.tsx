import Ionicons from '@expo/vector-icons/Ionicons';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { EditProfileShell } from '@/components/editProfile';
import { AppText } from '@/components/ui/AppText';
import { Input } from '@/components/ui/Input';
import { useStepSave } from '@/hooks/useStepSave';
import { PROFILE_STEPS } from '@/schemas/editProfile';
import { useAppTheme } from '@/theme/useAppTheme';
import { selectionHaptic } from '@/utils/haptic';

const STEP_INDEX = PROFILE_STEPS.findIndex((s) => s.id === 'interests');
const TOTAL = PROFILE_STEPS.length;
const MAX_INTERESTS = 10;

export default function InterestsStep() {
  const { spacing, colors } = useAppTheme();
  const [interestInput, setInterestInput] = useState('');

  const { draft, errors, saving, setField, handleBack, handleCancel, handleSkip, handleSave } = useStepSave(
    'interests',
    (d) => ({
      interests: Array.isArray(d.interests) ? (d.interests as string[]) : [],
    }),
  );

  const selected = useMemo(
    () => Array.isArray(draft.interests) ? (draft.interests as string[]) : [],
    [draft.interests],
  );
  const selectedRef = useRef(selected);
  useEffect(() => { selectedRef.current = selected; }, [selected]);

  const addInterest = useCallback(() => {
      const value = interestInput.trim();
      if (!value || selectedRef.current.length >= MAX_INTERESTS || selectedRef.current.some((item) => item.toLocaleLowerCase() === value.toLocaleLowerCase())) return;
      selectionHaptic();
      const current = selectedRef.current;
      const next = [...current, value];
      selectedRef.current = next;
      setField('interests', next);
      setInterestInput('');
  }, [interestInput, setField]);

  const removeInterest = useCallback((value: string) => {
    const next = selectedRef.current.filter((item) => item !== value);
    selectedRef.current = next;
    setField('interests', next);
  }, [setField]);

  const atMax = selected.length >= MAX_INTERESTS;

  return (
    <EditProfileShell
      stepIndex={STEP_INDEX}
      totalSteps={TOTAL}
      icon="heart-outline"
      title="Your Interests"
      subtitle="Pick up to 10 interests that best describe you."
      nextLabel="Save & Continue"
      nextLoading={saving}
      onBack={handleBack}
      onCancel={handleCancel}
      onSkip={handleSkip}
      onNext={() => void handleSave()}
    >
      <Animated.View entering={FadeIn.duration(220)} style={{ gap: spacing.md }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <AppText variant="caption" color="textMuted">
            {selected.length}/{MAX_INTERESTS} selected
          </AppText>
          {atMax ? (
            <AppText variant="caption" style={{ color: colors.primary }}>
              Maximum reached
            </AppText>
          ) : null}
        </View>

        <AppText variant="caption" color="textMuted">
          Add interests in your own words. You can add up to {MAX_INTERESTS}.
        </AppText>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <Input
              label="Interest"
              value={interestInput}
              onChangeText={setInterestInput}
              onSubmitEditing={addInterest}
              returnKeyType="done"
              placeholder="e.g. cooking, travel"
              maxLength={40}
              disabled={atMax}
            />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add interest"
            disabled={atMax || !interestInput.trim()}
            onPress={addInterest}
            style={{ width: 50, height: 50, marginBottom: 2, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: atMax || !interestInput.trim() ? colors.cardBorder : colors.primary }}
          >
            <Ionicons name="add" size={24} color="#fff" />
          </Pressable>
        </View>

        {selected.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {selected.map((interest) => (
              <Pressable
                key={interest}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${interest}`}
                onPress={() => removeInterest(interest)}
                style={{ minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.md, borderRadius: 24, borderWidth: 1, borderColor: colors.primary, backgroundColor: colors.primarySoft }}
              >
                <AppText variant="captionMedium" color="primary">{interest}</AppText>
                <Ionicons name="close-circle" size={16} color={colors.primary} />
              </Pressable>
            ))}
          </View>
        ) : (
          <View style={{ padding: spacing.md, borderRadius: 16, backgroundColor: colors.surface, alignItems: 'center', gap: spacing.xs }}>
            <Ionicons name="sparkles-outline" size={22} color={colors.textMuted} />
            <AppText variant="caption" color="textMuted">Your interests will appear here as chips.</AppText>
          </View>
        )}

        {errors.interests ? (
          <AppText variant="caption" color="danger" style={{ marginTop: spacing.xs }}>
            {errors.interests}
          </AppText>
        ) : null}
      </Animated.View>
    </EditProfileShell>
  );
}
