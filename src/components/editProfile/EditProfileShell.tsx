import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { type ReactNode, useMemo, useState } from "react";
import { PressableOpacity } from "@/components/ui/PressableOpacity";
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useMyProfile } from "@/api/profile/hooks/useProfile";
import { AppText } from "@/components/ui/AppText";
import { IconButton } from "@/components/ui/IconButton";
import { useAppTheme, useThemedStyles } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";
import {
  computeProfileStrength,
  PROFILE_SECTIONS,
  type ProfileSectionId,
} from "@/utils/profileStrength";

import { StepRail } from "./StepRail";

type EditProfileShellProps = {
  section: ProfileSectionId;
  nextLabel: string;
  nextLoading?: boolean;
  /** Blocks the main button, e.g. until the profile has loaded. */
  nextDisabled?: boolean;
  /** Shows a "Skip" button next to the main button when provided. */
  onSkip?: () => void;
  /** Called with the tapped step of the rail. */
  onSelectSection: (section: ProfileSectionId) => void;
  onNext: () => void;
  children: ReactNode;
};

export function EditProfileShell({
  section,
  nextLabel,
  nextLoading = false,
  nextDisabled = false,
  onSkip,
  onSelectSection,
  onNext,
  children,
}: EditProfileShellProps) {
  const t = useAppTheme();
  // Stable Animated.Value via lazy state initializer: reading
  // `useRef(...).current` during render trips the React Compiler.
  const [scale] = useState(() => new Animated.Value(1));
  const { data: profile } = useMyProfile();
  const { sections } = useMemo(() => computeProfileStrength(profile), [profile]);
  const stepIndex = sections.findIndex((item) => item.id === section);
  const totalSteps = sections.length;
  const isLastStep = stepIndex + 1 === totalSteps;
  const { title, description, icon } = PROFILE_SECTIONS[stepIndex]!;

  const styles = useThemedStyles((th) => ({
    root: {
      flex: 1,
      backgroundColor: th.colors.background,
    },
    keyboard: {
      flex: 1,
    },

    /* ── Header ────────────────────────────────────────────────── */
    header: {
      paddingHorizontal: th.spacing.lg,
      paddingTop: th.spacing.sm,
      paddingBottom: th.spacing.md,
      gap: th.spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: th.colors.cardBorder,
      backgroundColor: th.colors.background,
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "center",
    },
    headerSide: {
      width: th.ms(40),
      height: th.ms(40),
      justifyContent: "center",
    },
    headerCenter: {
      flex: 1,
      alignItems: "center",
      gap: 2,
    },
    headerTitle: {
      fontWeight: "700",
      letterSpacing: -0.2,
    },
    /* ── Content ───────────────────────────────────────────────── */
    scrollContent: {
      flexGrow: 1,
      paddingHorizontal: th.spacing.lg,
      paddingTop: th.spacing.lg,
      paddingBottom: th.spacing.xxl,
      backgroundColor: th.colors.surface,
    },
    titleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: th.spacing.md,
      marginBottom: th.spacing.lg,
    },
    iconBox: {
      width: th.ms(44),
      height: th.ms(44),
      borderRadius: th.radii.lg,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: th.colors.primarySoft,
    },
    titleTexts: {
      flex: 1,
    },

    /* ── Footer ────────────────────────────────────────────────── */
    footer: {
      paddingHorizontal: th.spacing.lg,
      paddingTop: th.spacing.md,
      paddingBottom: th.spacing.md,
      borderTopWidth: 1,
      borderTopColor: th.colors.cardBorder,
      backgroundColor: th.colors.background,
    },
    footerRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: th.spacing.md,
      width: "100%",
      maxWidth: th.ms(460),
      alignSelf: "center",
    },
    actionBase: {
      height: th.ms(56),
      borderRadius: th.radii.pill,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: th.spacing.sm,
    },
    nextButton: {
      paddingHorizontal: th.spacing.lg,
      backgroundColor: th.colors.primary,
      shadowColor: th.colors.primary,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.28,
      shadowRadius: 12,
      elevation: 6,
    },
    nextLabel: {
      fontWeight: "700",
      fontSize: th.fs(16),
    },
    nextArrow: {
      width: th.ms(28),
      height: th.ms(28),
      borderRadius: th.ms(14),
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "rgba(255,255,255,0.22)",
    },
    skipButton: {
      paddingHorizontal: th.spacing.lg,
      borderWidth: 1.5,
      borderColor: th.colors.cardBorder,
      backgroundColor: th.colors.card,
    },
    skipLabel: {
      fontWeight: "600",
      fontSize: th.fs(15),
    },
  }));

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/profile");
  };

  const animateScale = (to: number) =>
    Animated.spring(scale, {
      toValue: to,
      useNativeDriver: true,
      speed: 40,
      bounciness: 0,
    }).start();

  const handleNext = () => {
    if (nextLoading) return;
    selectionHaptic();
    onNext();
  };

  return (
    <SafeAreaView edges={["top", "bottom"]} style={styles.root}>
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* ── Header ───────────────────────────────────────────── */}
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <View style={styles.headerSide}>
              <IconButton
                icon="arrow-back"
                tone="ghost"
                size={40}
                accessibilityLabel="Go back"
                disabled={nextLoading}
                onPress={goBack}
              />
            </View>

            <View style={styles.headerCenter}>
              <AppText
                variant="h3"
                align="center"
                style={styles.headerTitle}
                accessibilityRole="header"
              >
                Edit profile
              </AppText>

              <AppText variant="caption" color="textMuted">
                Step {stepIndex + 1} of {totalSteps}
              </AppText>
            </View>

            <View style={[styles.headerSide, { alignItems: "flex-end" }]}>
              <IconButton
                icon="close"
                tone="ghost"
                size={40}
                accessibilityLabel="Close profile editing"
                disabled={nextLoading}
                onPress={() => router.dismissTo("/(tabs)/profile")}
              />
            </View>
          </View>

          <StepRail
            sections={sections}
            current={section}
            disabled={nextLoading}
            onSelect={onSelectSection}
          />
        </View>

        {/* ── Content ──────────────────────────────────────────── */}
        <ScrollView
          style={{ flex: 1, backgroundColor: t.colors.surface }}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={
            Platform.OS === "ios" ? "interactive" : "on-drag"
          }
        >
          <View style={styles.titleRow}>
            <View style={styles.iconBox}>
              <Ionicons name={icon} size={t.ms(21)} color={t.colors.primary} />
            </View>
            <View style={styles.titleTexts}>
              <AppText variant="h2" accessibilityRole="header">
                {title}
              </AppText>
              <AppText variant="caption" color="textMuted">
                {description}
              </AppText>
            </View>
          </View>

          {children}
        </ScrollView>

        {/* ── Sticky footer ────────────────────────────────────── */}
        <View style={styles.footer}>
          <View style={styles.footerRow}>
            {onSkip ? (
              <PressableOpacity
                accessibilityRole="button"
                accessibilityLabel="Skip this step"
                disabled={nextLoading}
                onPress={() => {
                  selectionHaptic();
                  onSkip();
                }}
                pressedOpacity={0.7}
                style={[
                  styles.actionBase,
                  styles.skipButton,
                  { flex: 1, opacity: nextLoading ? 0.45 : 1 },
                ]}
              >
                <AppText
                  variant="bodyMedium"
                  color="textMuted"
                  style={styles.skipLabel}
                >
                  Skip
                </AppText>
              </PressableOpacity>
            ) : null}

            <Animated.View
              style={{ flex: onSkip ? 2 : 1, transform: [{ scale }] }}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  nextLoading
                    ? `${nextLabel} in progress`
                    : isLastStep
                      ? `${nextLabel} — finish profile setup`
                      : nextLabel
                }
                accessibilityState={{
                  disabled: nextLoading || nextDisabled,
                  busy: nextLoading,
                }}
                disabled={nextLoading || nextDisabled}
                onPress={handleNext}
                onPressIn={() => animateScale(0.97)}
                onPressOut={() => animateScale(1)}
                style={[
                  styles.actionBase,
                  styles.nextButton,
                  { opacity: nextDisabled ? 0.45 : nextLoading ? 0.85 : 1 },
                ]}
              >
                <AppText
                  variant="bodyMedium"
                  color="textInverse"
                  style={styles.nextLabel}
                >
                  {nextLoading
                    ? "Saving..."
                    : isLastStep
                      ? "Finish"
                      : nextLabel}
                </AppText>

                <View style={styles.nextArrow}>
                  {nextLoading ? (
                    <ActivityIndicator
                      size="small"
                      color={t.colors.textInverse}
                    />
                  ) : (
                    <Ionicons
                      name={isLastStep ? "checkmark" : "arrow-forward"}
                      size={t.ms(16)}
                      color={t.colors.textInverse}
                    />
                  )}
                </View>
              </Pressable>
            </Animated.View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
