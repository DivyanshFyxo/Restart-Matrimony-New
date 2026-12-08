import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import type { EditProfileDraft, EditProfileValue, ProfileStep } from '@/schemas/editProfile';
import { useAppTheme } from '@/theme/useAppTheme';
import { selectionHaptic } from '@/utils/haptic';

type ReviewStepProps = {
  steps: ProfileStep[];
  draft: EditProfileDraft;
  onEditStep: (index: number) => void;
};

function hasValue(value: EditProfileValue | undefined): boolean {
  if (Array.isArray(value)) return value.length > 0;
  return typeof value === 'string' && value.trim().length > 0;
}

function displayValue(value: EditProfileValue | undefined): string {
  if (Array.isArray(value)) return value.join(', ');
  return value?.trim() || 'Not provided';
}

/** Read-only summary; tapping a section returns to that step for quick edits. */
export function ReviewStep({ steps, draft, onEditStep }: ReviewStepProps) {
  const { colors, spacing, ms } = useAppTheme();

  return (
    <View style={{ gap: spacing.md }}>
      {steps.map((step, index) => {
        const rows = step.fields.filter((field) => hasValue(draft[field.key]));
        const isPhotos = step.kind === 'photos';
        const photoCount = Array.isArray(draft.galleryPhotos) ? draft.galleryPhotos.length : 0;
        const hasPhoto = isPhotos && (photoCount > 0 || hasValue(draft.profilePhoto));
        if (!rows.length && !hasPhoto) return null;

        return (
          <Pressable
            key={step.id}
            accessibilityRole="button"
            accessibilityLabel={`Edit ${step.title}`}
            onPress={() => {
              selectionHaptic();
              onEditStep(index);
            }}
            style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}
          >
            <Card>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                <View
                  style={{
                    width: ms(30),
                    height: ms(30),
                    borderRadius: ms(15),
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: colors.primarySoft,
                  }}
                >
                  <Ionicons name="checkmark" size={ms(15)} color={colors.primary} />
                </View>
                <AppText variant="h3" style={{ fontWeight: '600', flexShrink: 1 }}>
                  {step.title}
                </AppText>
                <View style={{ flex: 1 }} />
                <Ionicons name="create-outline" size={ms(15)} color={colors.textMuted} />
              </View>

              <View style={{ marginTop: spacing.md, gap: spacing.xs }}>
                {isPhotos ? (
                  <>
                    <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                      <AppText variant="caption" color="textMuted" style={{ width: '36%' }}>
                        Gallery
                      </AppText>
                      <AppText variant="caption" style={{ flex: 1 }}>
                        {photoCount} {photoCount === 1 ? 'photo' : 'photos'} added
                      </AppText>
                    </View>
                    <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                      <AppText variant="caption" color="textMuted" style={{ width: '36%' }}>
                        Profile photo
                      </AppText>
                      <AppText variant="caption" style={{ flex: 1 }}>
                        {hasValue(draft.profilePhoto) ? 'Selected' : 'Not selected'}
                      </AppText>
                    </View>
                  </>
                ) : null}
                {rows.map((field) => (
                  <View key={field.key} style={{ flexDirection: 'row', gap: spacing.sm }}>
                    <AppText
                      variant="caption"
                      color="textMuted"
                      style={{ width: '36%', lineHeight: ms(17) }}
                    >
                      {field.label}
                    </AppText>
                    <AppText variant="caption" style={{ flex: 1, lineHeight: ms(17) }}>
                      {displayValue(draft[field.key])}
                    </AppText>
                  </View>
                ))}
              </View>
            </Card>
          </Pressable>
        );
      })}
    </View>
  );
}
