import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { type ReactNode, useState } from "react";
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

import { AppText } from "@/components/ui/AppText";
import { IconButton } from "@/components/ui/IconButton";
import { useAppTheme, useThemedStyles } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";

type EditProfileShellProps = {
  stepIndex: number;
  totalSteps: number;
  icon?: string;
  eyebrow?: string;
  title: string;
  subtitle: string;
  nextLabel: string;
  nextLoading?: boolean;
  /** Shows a "Skip" button next to the main button when provided. */
  onSkip?: () => void;
  onBack: () => void;
  /** Called after the user confirms discarding. Defaults to the profile tab. */
  onCancel?: () => void;
  onNext: () => void;
  children: ReactNode;
};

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
  // Stable Animated.Value via lazy state initializer: reading
  // `useRef(...).current` during render trips the React Compiler.
  const [scale] = useState(() => new Animated.Value(1));
  const canGoBack = stepIndex > 0;
  const isLastStep = stepIndex + 1 === totalSteps;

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
    headerStepBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: th.spacing.sm,
      paddingVertical: 2,
      borderRadius: th.radii.pill,
      backgroundColor: th.colors.primarySoft,
    },
    headerStepText: {
      fontWeight: "600",
      fontSize: th.ms(11),
      letterSpacing: 0.3,
    },

    /* ── Progress ──────────────────────────────────────────────── */
    progressWrap: {
      gap: 6,
    },
    progressRow: {
      flexDirection: "row",
      gap: 6,
    },
    segment: {
      flex: 1,
      height: th.ms(4),
      borderRadius: th.radii.pill,
      overflow: "hidden",
    },

    /* ── Content ───────────────────────────────────────────────── */
    scrollContent: {
      flexGrow: 1,
      paddingHorizontal: th.spacing.lg,
      paddingTop: th.spacing.xl,
      paddingBottom: th.spacing.xxl ?? th.spacing.xl,
    },
    eyebrow: {
      letterSpacing: th.ms(1.2),
      marginBottom: th.spacing.sm,
    },
    titleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: th.spacing.md,
      marginBottom: th.spacing.sm,
    },
    iconBox: {
      width: th.ms(44),
      height: th.ms(44),
      borderRadius: th.radii.lg,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: th.colors.primarySoft,
    },
    title: {
      fontWeight: "800",
      flexShrink: 1,
      letterSpacing: -0.4,
    },
    subtitle: {
      lineHeight: th.ms(22),
      marginBottom: th.spacing.xl,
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

  const closeEditor = () => {
    if (onCancel) {
      router.replace("/(tabs)/profile");
      onCancel();
      return;
    }
  };

  const handleCancel = () => {
    // selectionHaptic();
    closeEditor();
    // Alert.alert(
    //   "Discard changes?",
    //   "Your changes on this step will not be saved.",
    //   [
    //     { text: "Keep editing", style: "cancel" },
    //     { text: "Discard", style: "destructive", onPress: closeEditor },
    //   ],
    // );
  };

  const handleBack = () => {
    // selectionHaptic();
    onBack();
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
              {canGoBack ? (
                <IconButton
                  icon="arrow-back"
                  tone="ghost"
                  size={40}
                  accessibilityLabel="Go back to previous step"
                  disabled={nextLoading}
                  onPress={handleBack}
                />
              ) : (
                <IconButton
                  icon="arrow-back"
                  tone="ghost"
                  size={40}
                  accessibilityLabel="Go back to profile"
                  disabled={nextLoading}
                  onPress={handleCancel}
                />
              )}
            </View>

            <View style={styles.headerCenter}>
              <AppText
                variant="h2"
                align="center"
                style={styles.headerTitle}
                accessibilityRole="header"
              >
                Update profile
              </AppText>

              <View style={styles.headerStepBadge}>
                <View
                  style={{
                    width: 5,
                    height: 5,
                    borderRadius: 3,
                    backgroundColor: t.colors.primary,
                  }}
                />
                <AppText
                  color="primary"
                  style={styles.headerStepText}
                  accessibilityLabel={`Step ${stepIndex + 1} of ${totalSteps}`}
                >
                  STEP {stepIndex + 1} OF {totalSteps}
                </AppText>
              </View>
            </View>

            <View style={[styles.headerSide, { alignItems: "flex-end" }]}>
              <IconButton
                icon="close"
                tone="ghost"
                size={40}
                accessibilityLabel="Close profile editing"
                disabled={nextLoading}
                onPress={handleCancel}
              />
            </View>
          </View>

          {/* Segmented progress — completed segments fill instantly,
              the "current" one animates in via width override */}
          <View
            style={styles.progressWrap}
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel="Profile editing progress"
            accessibilityValue={{
              min: 1,
              max: totalSteps,
              now: stepIndex + 1,
              text: `Step ${stepIndex + 1} of ${totalSteps}`,
            }}
          >
            <View style={styles.progressRow}>
              {Array.from({ length: totalSteps }).map((_, index) => {
                const state =
                  index < stepIndex
                    ? "done"
                    : index === stepIndex
                      ? "active"
                      : "idle";
                return (
                  <View
                    key={index}
                    style={[
                      styles.segment,
                      {
                        backgroundColor:
                          state === "done"
                            ? t.colors.primary
                            : state === "active"
                              ? t.colors.primary
                              : t.colors.cardBorder,
                        opacity:
                          state === "done" ? 0.55 : state === "active" ? 1 : 1,
                      },
                    ]}
                  >
                    {/* Subtle shine on the current segment */}
                    {state === "active" && (
                      <View
                        style={{
                          position: "absolute",
                          inset: 0,
                          backgroundColor: "rgba(255,255,255,0.3)",
                        }}
                      />
                    )}
                  </View>
                );
              })}
            </View>
          </View>
        </View>

        {/* ── Content ──────────────────────────────────────────── */}
        <ScrollView
          key={stepIndex}
          style={{ flex: 1 }}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={
            Platform.OS === "ios" ? "interactive" : "on-drag"
          }
        >
          {eyebrow ? (
            <AppText variant="overline" color="primary" style={styles.eyebrow}>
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

            <AppText
              variant="h1"
              style={styles.title}
              accessibilityRole="header"
            >
              {title}
            </AppText>
          </View>

          <AppText variant="body" color="textMuted" style={styles.subtitle}>
            {subtitle}
          </AppText>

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
                  disabled: nextLoading,
                  busy: nextLoading,
                }}
                disabled={nextLoading}
                onPress={handleNext}
                onPressIn={() => animateScale(0.97)}
                onPressOut={() => animateScale(1)}
                style={[
                  styles.actionBase,
                  styles.nextButton,
                  { opacity: nextLoading ? 0.85 : 1 },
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
