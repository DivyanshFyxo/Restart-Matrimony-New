
import Ionicons from '@expo/vector-icons/Ionicons';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { useDropdownOptions } from '@/api/dropdown/useDropdown';
import { useMyProfile } from '@/api/profile/hooks/useProfile';
import { EditProfileShell } from '@/components/editProfile';
import { AppText } from '@/components/ui/AppText';
import { SelectField } from '@/components/ui/SelectField';
import { useStepSave } from '@/hooks/useStepSave';
import { PROFILE_STEPS, type ChoiceOption } from '@/schemas/editProfile';
import { useAppTheme, useThemedStyles } from '@/theme/useAppTheme';
import { selectionHaptic } from '@/utils/haptic';

/* -------------------------------------------------------------------------- */
/*                                   Config                                   */
/* -------------------------------------------------------------------------- */

const STEP = PROFILE_STEPS.find((s) => s.id === 'identity')!;
const STEP_INDEX = PROFILE_STEPS.findIndex((s) => s.id === 'identity');
const TOTAL = PROFILE_STEPS.length;

const INTRO_MAX_LENGTH = 180;

function normalizeGenderValue(value: unknown, options: ChoiceOption[]): string {
  if (typeof value !== 'string' || !value.trim()) return '';
  const raw = value.trim().toLowerCase();
  const match = options.find(
    (option) => option.value.toLowerCase() === raw || option.label.toLowerCase() === raw,
  );
  return match?.value ?? '';
}



/* -------------------------------------------------------------------------- */
/*                               Section Label                                */
/* -------------------------------------------------------------------------- */

function SectionLabel({
  title,
  hint,
  required = true,
}: {
  title: string;
  hint?: string;
  required?: boolean;
}) {
  const t = useAppTheme();

  return (
    <View style={{ marginBottom: t.spacing.md, gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <AppText variant="bodyMedium" maxFontSizeMultiplier={t.maxFontScale}>
          {title}
        </AppText>

        {required && (
          <AppText variant="bodyMedium" color="primary">
            {' '}*
          </AppText>
        )}
      </View>

      {hint && (
        <AppText variant="caption" color="textMuted" maxFontSizeMultiplier={t.maxFontScale}>
          {hint}
        </AppText>
      )}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                 About Me                                   */
/* -------------------------------------------------------------------------- */

const IntroInput = memo(function IntroInput({
  value,
  error,
  onChangeText,
}: {
  value: string;
  error?: string;
  onChangeText: (text: string) => void;
}) {
  const t = useAppTheme();
  const [focused, setFocused] = useState(false);

  const styles = useThemedStyles((th) => ({
    container: {
      borderRadius: th.radii.xl,
      borderWidth: focused ? 1.6 : 1,
      borderColor: error
        ? th.colors.danger
        : focused
          ? th.colors.primary
          : th.colors.cardBorder,
      backgroundColor: th.colors.card,
      padding: th.spacing.md,
    },

    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: th.spacing.md,
    },

    inputRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: th.spacing.sm,
    },

    inputIcon: {
      marginTop: 3,
    },

    input: {
      flex: 1,
      minHeight: th.ms(100),
      padding: 0,
      textAlignVertical: 'top',
      fontFamily: 'Poppins_400Regular',
      fontSize: th.fs(14),
      lineHeight: Math.round(th.fs(14) * 1.55),
      color: th.colors.text,
    },

    divider: {
      height: 1,
      backgroundColor: th.colors.cardBorder,
      marginTop: th.spacing.sm,
      marginBottom: th.spacing.sm,
    },

    footer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },

    errorRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: th.spacing.xs,
      marginTop: th.spacing.sm,
    },
  }));

  const remaining = INTRO_MAX_LENGTH - value.length;
  const nearLimit = remaining <= 20;

  return (
    <View>
      <View style={styles.container}>
        <View style={styles.topRow}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 7,
            }}
          >
            <Ionicons
              name="create-outline"
              size={t.iconSizes.sm}
              color={t.colors.primary}
            />

            <AppText variant="captionMedium" color="textMuted">
              YOUR INTRODUCTION
            </AppText>
          </View>

          <AppText variant="caption" color="textMuted">
            Optional
          </AppText>
        </View>

        <View style={styles.inputRow}>
          <Ionicons
            name="chatbubble-ellipses-outline"
            size={t.iconSizes.md}
            color={
              focused
                ? t.colors.primary
                : t.colors.textMuted
            }
            style={styles.inputIcon}
          />

          <TextInput
            value={value}
            onChangeText={onChangeText}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder="Tell us a little about yourself, your interests and what makes you unique..."
            placeholderTextColor={t.colors.textMuted}
            multiline
            scrollEnabled={false}
            maxLength={INTRO_MAX_LENGTH}
            autoCapitalize="sentences"
            autoCorrect
            textAlignVertical="top"
            returnKeyType="default"
            selectionColor={t.colors.primary}
            accessibilityLabel="About me"
            accessibilityHint="Write a short introduction about yourself"
            maxFontSizeMultiplier={t.maxFontScale}
            style={styles.input}
          />
        </View>

        <View style={styles.divider} />

        <View style={styles.footer}>
          <AppText variant="caption" color="textMuted">
            Keep it natural and authentic.
          </AppText>

          <AppText
            variant="captionMedium"
            style={{
              color: nearLimit
                ? t.colors.danger
                : t.colors.textMuted,
            }}
          >
            {remaining} left
          </AppText>
        </View>
      </View>

      {error && (
        <Animated.View
          entering={FadeIn.duration(180)}
          style={styles.errorRow}
        >
          <Ionicons
            name="alert-circle"
            size={t.iconSizes.sm}
            color={t.colors.danger}
          />

          <AppText
            variant="caption"
            color="danger"
            style={{ flex: 1 }}
          >
            {error}
          </AppText>
        </Animated.View>
      )}
    </View>
  );
});

/* -------------------------------------------------------------------------- */
/*                                Privacy Note                                */
/* -------------------------------------------------------------------------- */

const PrivacyNote = memo(function PrivacyNote() {
  const t = useAppTheme();

  const styles = useThemedStyles((th) => ({
    container: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: th.spacing.md,
      padding: th.spacing.md,
      borderRadius: th.radii.xl,
      backgroundColor: th.colors.primarySoft,
      borderWidth: 1,
      borderColor: th.colors.primary + '26',
    },

    iconContainer: {
      width: th.ms(38),
      height: th.ms(38),
      borderRadius: th.radii.md,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: th.colors.primary + '1A',
    },

    content: {
      flex: 1,
      gap: 4,
    },

    description: {
      lineHeight: Math.round(th.fs(12) * 1.55),
    },
  }));

  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        <Ionicons
          name="shield-checkmark-outline"
          size={t.iconSizes.md}
          color={t.colors.primary}
        />
      </View>

      <View style={styles.content}>
        <AppText variant="bodyMedium" color="primary">
          Your privacy matters
        </AppText>

        <AppText
          variant="caption"
          color="textMuted"
          style={styles.description}
        >
          You can change this information anytime. Your identity
          is only shared with verified members.
        </AppText>
      </View>
    </View>
  );
});

/* -------------------------------------------------------------------------- */
/*                                Main Screen                                 */
/* -------------------------------------------------------------------------- */

export default function IdentityStep() {
  const t = useAppTheme();
  const { data: myProfile } = useMyProfile();
  const dropdownOptions = useDropdownOptions(['gender']);
  const genderOptions = dropdownOptions.gender;

  const {
    draft,
    errors,
    saving,
    setField,
    handleBack,
    handleCancel,
    handleSkip,
    handleSave,
  } = useStepSave('identity', (d) => ({
    gender: d.iAm as string,
    bio: d.shortIntro as string,
  }));

  const profileGender = normalizeGenderValue(myProfile?.gender, genderOptions);
  const draftGender = normalizeGenderValue(draft.iAm, genderOptions) || profileGender;
  const [selectedGender, setSelectedGender] = useState<string>(draftGender);
  const hasUserSelectedRef = useRef(false);
  const hasHydratedFromProfileRef = useRef(false);

  useEffect(() => {
    if (hasUserSelectedRef.current || hasHydratedFromProfileRef.current) return;
    if (!myProfile || genderOptions.length === 0) return;

    const nextGender = normalizeGenderValue(myProfile.gender, genderOptions);
    if (nextGender) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from profile API
      setSelectedGender(nextGender);
      setField('iAm', nextGender);
    }

    const nextBio = myProfile.about ?? myProfile.bio ?? '';
    if (nextBio && !String(draft.shortIntro ?? '').trim()) {
      setField('shortIntro', nextBio);
    }

    hasHydratedFromProfileRef.current = true;
  }, [draft.shortIntro, genderOptions, myProfile, setField]);

  const intro = typeof draft.shortIntro === 'string' ? draft.shortIntro : '';

  /* --------------------------- Gender Selection -------------------------- */

  const selectGender = useCallback(
    (value: string | string[]) => {
      const next = typeof value === 'string' ? value : (value[0] ?? '');
      if (selectedGender === next) return;

      Keyboard.dismiss();

      // Immediately update selected field.
      setSelectedGender(next);

      // Prevent async draft hydration from replacing this choice.
      hasUserSelectedRef.current = true;

      // Persist selection in existing profile draft.
      setField('iAm', next);

      selectionHaptic();
    },
    [selectedGender, setField],
  );

  /* ----------------------------- About Me -------------------------------- */

  const changeIntro = useCallback(
    (text: string) => {
      setField('shortIntro', text);
    },
    [setField],
  );

  /* -------------------------------- Render -------------------------------- */

  return (
    <EditProfileShell
      stepIndex={STEP_INDEX}
      totalSteps={TOTAL}
      icon={STEP.icon}
      eyebrow={STEP.eyebrow}
      title={STEP.title}
      subtitle={STEP.subtitle}
      nextLabel="Save & Continue"
      nextLoading={saving}
      onBack={handleBack}
      onCancel={handleCancel}
      onSkip={handleSkip}
      onNext={() => void handleSave()}
    >
      <Animated.View
        entering={FadeInDown.duration(280)}
        style={{ gap: t.spacing.xl }}
      >
        {/* Gender */}
        <View style={{ width: '100%' }}>
          <SelectField
            label="I am a"
            required
            value={selectedGender}
            options={genderOptions}
            onChange={selectGender}
            placeholder="Select your gender"
            helperText="Choose the option that best describes you."
            error={errors.iAm}
          />
        </View>

        {/* About Me */}

        <View>
          <SectionLabel
            title="About me"
            hint="A little introduction helps potential matches get to know you."
            required={false}
          />

          <IntroInput
            value={intro}
            error={errors.shortIntro}
            onChangeText={changeIntro}
          />
        </View>

        {/* Privacy */}

        <PrivacyNote />
      </Animated.View>
    </EditProfileShell>
  );
}
