
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { useAppTheme, useThemedStyles } from '@/theme/useAppTheme';
import { selectionHaptic } from '@/utils/haptic';

type EditProfileShellProps = {
  stepIndex: number;
  totalSteps: number;
  icon?: string;
  eyebrow?: string;
  title: string;
  subtitle: string;
  nextLabel: string;
  nextLoading?: boolean;
  onSkip?: () => void;
  onBack: () => void;
  onCancel: () => void;
  onNext: () => void;
  children: ReactNode;
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

export function EditProfileShell({
  stepIndex,
  totalSteps,
  icon,
  eyebrow,
  title,
  subtitle,
  nextLabel,
  nextLoading = false,
  onSkip,
  onBack,
  onCancel,
  onNext,
  children,
}: EditProfileShellProps) {
  const t = useAppTheme();

  const safeTotal = Math.max(1, totalSteps);
  const currentStep = clamp(stepIndex + 1, 1, safeTotal);
  const progress = useSharedValue(currentStep / safeTotal);

  const styles = useThemedStyles((th) => ({
    root: {
      flex: 1,
      backgroundColor: th.colors.background,
    },

    keyboard: {
      flex: 1,
    },

    header: {
      minHeight: th.ms(62),
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: th.spacing.lg,
      borderBottomWidth: 1,
      borderBottomColor: th.colors.cardBorder,
    },

    backButton: {
      position: 'absolute',
      left: th.spacing.lg,
      zIndex: 2,
    },

    headerTitle: {
      fontWeight: '700',
    },

    stepBadge: {

      paddingHorizontal: th.spacing.md,
      paddingVertical: th.spacing.xs,
      borderRadius: th.radii.pill,
      backgroundColor: th.colors.primarySoft,
    },

    progressSection: {
      paddingHorizontal: th.spacing.lg,
      paddingTop: th.spacing.md,
      paddingBottom: th.spacing.sm,
    },

    progressInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: th.spacing.sm,
    },

    progressTrack: {
      height: th.ms(5),
      borderRadius: th.radii.pill,
      overflow: 'hidden',
      backgroundColor: th.colors.cardBorder,
    },

    progressFill: {
      height: '100%',
      borderRadius: th.radii.pill,
      backgroundColor: th.colors.primary,
    },

    scrollContent: {
      flexGrow: 1,
      paddingHorizontal: th.spacing.lg,
      paddingTop: th.spacing.xl,
      paddingBottom: th.spacing.xxl ?? th.spacing.xl,
    },

    eyebrow: {
      letterSpacing: th.ms(1.4),
      marginBottom: th.spacing.sm,
    },

    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: th.spacing.md,
      marginBottom: th.spacing.sm,
    },

    iconBox: {
      width: th.ms(44),
      height: th.ms(44),
      borderRadius: th.radii.lg,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: th.colors.primarySoft,
    },

    title: {
      fontWeight: '800',
      flexShrink: 1,
    },

    subtitle: {
      lineHeight: th.ms(22),
      marginBottom: th.spacing.xl,
    },

    footer: {
      paddingHorizontal: th.spacing.lg,
      paddingTop: th.spacing.md,
      paddingBottom: th.spacing.md,
      borderTopWidth: 1,
      borderTopColor: th.colors.cardBorder,
      backgroundColor: th.colors.background,
    },

    nextButtonWrapper: {
      width: '100%',
      alignSelf: 'center',
      maxWidth: th.ms(420),
    },

    footerMeta: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: th.spacing.sm,
      gap: th.spacing.md,
    },

    cancelButton: {
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: th.ms(44),
      paddingVertical: th.spacing.xs,
    },
  }));

  useEffect(() => {
    progress.value = withTiming(currentStep / safeTotal, {
      duration: 350,
    });
  }, [currentStep, safeTotal, progress]);

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  const handleCancel = () => {
    selectionHaptic();
    onCancel();
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.root}>
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Header */}
        <View style={styles.header}>
          <IconButton
            icon="arrow-back"
            tone="ghost"
            size={40}
            accessibilityLabel="Go back to previous step"
            onPress={onBack}
            style={styles.backButton}
          />

          <AppText variant="h2" align="center" style={styles.headerTitle}>
            Update Profile
          </AppText>

          <View style={styles.stepBadge}>
            <AppText variant="captionMedium" color="primary">
              {currentStep} / {safeTotal}
            </AppText>
          </View>
        </View>

        {/* Progress */}
        <View style={styles.progressSection}>
          <View style={styles.progressInfo}>
            <AppText variant="captionMedium" color="textMuted">
              STEP PROGRESS
            </AppText>

            <AppText variant="captionMedium" color="primary">
              {Math.round((currentStep / safeTotal) * 100)}%
            </AppText>
          </View>

          <View style={styles.progressTrack}>
            <Animated.View
              style={[styles.progressFill, progressStyle]}
            />
          </View>
        </View>

        {/* Content */}
        <ScrollView
          key={stepIndex}
          style={{ flex: 1 }}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={
            Platform.OS === 'ios' ? 'interactive' : 'on-drag'
          }
        >
          <Animated.View
            key={`step-${stepIndex}`}
            entering={FadeInDown.duration(300).springify().damping(20)}
          >
            {eyebrow ? (
              <AppText
                variant="overline"
                color="primary"
                style={styles.eyebrow}
              >
                {eyebrow.toUpperCase()}
              </AppText>
            ) : null}

            <View style={styles.titleRow}>
              {icon ? (
                <View style={styles.iconBox}>
                  <Ionicons
                    name={icon as never}
                    size={t.ms(21)}
                    color={t.colors.primary}
                  />
                </View>
              ) : null}

              <AppText variant="h1" style={styles.title}>
                {title}
              </AppText>
            </View>

            <AppText
              variant="body"
              color="textMuted"
              style={styles.subtitle}
            >
              {subtitle}
            </AppText>

            {children}
          </Animated.View>
        </ScrollView>

        {/* Sticky Footer */}
        <View style={styles.footer}>
          <View style={styles.nextButtonWrapper}>
            <Button
              title={nextLabel}
              size="md"
              shape="pill"
              loading={nextLoading}
              rightIcon={
                nextLoading ? undefined : (
                  <Ionicons
                    name="arrow-forward"
                    size={t.ms(18)}
                    color={t.colors.textInverse}
                  />
                )
              }
              onPress={onNext}
            />
          </View>

          <Animated.View
            entering={FadeIn.duration(250)}
            style={[styles.footerMeta, onSkip ? { justifyContent: 'space-between' } : null]}
          >
            {onSkip ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Skip this step"
                disabled={nextLoading}
                hitSlop={8}
                onPress={() => {
                  selectionHaptic();
                  onSkip();
                }}
                style={({ pressed }) => [styles.cancelButton, { opacity: nextLoading ? 0.45 : pressed ? 0.5 : 1 }]}
              >
                <AppText variant="bodyMedium" color="primary">Skip this step</AppText>
              </Pressable>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cancel and close profile editing"
              hitSlop={8}
              disabled={nextLoading}
              onPress={handleCancel}
              style={({ pressed }) => [
                styles.cancelButton,
                { opacity: pressed ? 0.5 : 1 },
              ]}
            >
              <AppText variant="bodyMedium" color="textMuted">
                Cancel and exit
              </AppText>
            </Pressable>
          </Animated.View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
