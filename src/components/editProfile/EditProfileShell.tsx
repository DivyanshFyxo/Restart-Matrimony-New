import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { type ReactNode } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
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
  /** Shows a "Skip this step" link under the main button when provided. */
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

  const styles = useThemedStyles((th) => ({
    root: {
      flex: 1,
      backgroundColor: th.colors.background,
    },
    keyboard: {
      flex: 1,
    },

    /* Header */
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
    },
    progressRow: {
      flexDirection: "row",
      gap: th.spacing.xs,
    },
    segment: {
      flex: 1,
      height: th.ms(4),
      borderRadius: th.radii.pill,
    },

    /* Content */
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
    },
    subtitle: {
      lineHeight: th.ms(22),
      marginBottom: th.spacing.xl,
    },

    /* Footer */
    footer: {
      paddingHorizontal: th.spacing.lg,
      paddingTop: th.spacing.md,
      paddingBottom: th.spacing.sm,
      borderTopWidth: 1,
      borderTopColor: th.colors.cardBorder,
      backgroundColor: th.colors.background,
    },
    nextButtonWrapper: {
      width: "100%",
      alignSelf: "center",
      maxWidth: th.ms(420),
    },
    skipButton: {
      alignSelf: "center",
      alignItems: "center",
      justifyContent: "center",
      minHeight: th.ms(44),
      marginTop: th.spacing.xs,
      paddingHorizontal: th.spacing.lg,
    },
  }));

  const closeEditor = () => {
    if (onCancel) {
      onCancel();
      return;
    }
    router.replace("/(tabs)/profile");
  };

  const handleCancel = () => {
    selectionHaptic();
    Alert.alert(
      "Discard changes?",
      "Your changes on this step will not be saved.",
      [
        { text: "Keep editing", style: "cancel" },
        { text: "Discard", style: "destructive", onPress: closeEditor },
      ],
    );
  };

  const handleBack = () => {
    selectionHaptic();
    onBack();
  };

  return (
    <SafeAreaView edges={["top", "bottom"]} style={styles.root}>
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <View style={styles.headerSide}>
              <IconButton
                icon="arrow-back"
                tone="ghost"
                size={40}
                accessibilityLabel="Go back to previous step"
                disabled={nextLoading}
                onPress={handleBack}
              />
            </View>

            <View style={styles.headerCenter}>
              <AppText variant="h2" align="center" style={styles.headerTitle}>
                Update profile
              </AppText>
              <AppText variant="caption" color="textMuted" align="center">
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
                onPress={handleCancel}
              />
            </View>
          </View>

          <View
            style={styles.progressRow}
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
            {Array.from({ length: totalSteps }).map((_, index) => (
              <View
                key={index}
                style={[
                  styles.segment,
                  {
                    backgroundColor:
                      index <= stepIndex
                        ? t.colors.primary
                        : t.colors.cardBorder,
                    opacity: index < stepIndex ? 0.55 : 1,
                  },
                ]}
              />
            ))}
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

        {/* Sticky footer */}
        <View style={styles.footer}>
          <View style={styles.nextButtonWrapper}>
            <Button
              title={nextLabel}
              size="md"
              shape="pill"
              loading={nextLoading}
              disabled={nextLoading}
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
              style={({ pressed }) => [
                styles.skipButton,
                { opacity: nextLoading ? 0.45 : pressed ? 0.5 : 1 },
              ]}
            >
              <AppText variant="bodyMedium" color="primary">
                Skip for now
              </AppText>
            </Pressable>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
