import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { type ReactNode } from "react";
import {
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
  onSkip?: () => void;
  onBack: () => void;
  onCancel: () => void;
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
  onCancel: _onCancel,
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

    footer: {
      paddingHorizontal: th.spacing.lg,
      paddingTop: th.spacing.md,
      paddingBottom: th.spacing.md,
      borderTopWidth: 1,
      borderTopColor: th.colors.cardBorder,
      backgroundColor: th.colors.background,
    },

    nextButtonWrapper: {
      width: "100%",
      alignSelf: "center",
      maxWidth: th.ms(420),
    },

    footerMeta: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: th.spacing.sm,
      gap: th.spacing.md,
    },

    footerCenter: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      minHeight: th.ms(44),
    },

    cancelButton: {
      alignItems: "center",
      justifyContent: "center",
      minHeight: th.ms(44),
      paddingHorizontal: th.spacing.md,
      paddingVertical: th.spacing.xs,
    },
  }));

  const handleCancel = () => {
    selectionHaptic();
    router.replace("/(tabs)/profile");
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
                onPress={onBack}
              />
            </View>

            <View style={styles.headerCenter}>
              <AppText variant="h2" align="center" style={styles.headerTitle}>
                Update Profile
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

          <View style={styles.progressRow}>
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
          <View key={`step-${stepIndex}`}>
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

            <AppText variant="body" color="textMuted" style={styles.subtitle}>
              {subtitle}
            </AppText>

            {children}
          </View>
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

          <View style={styles.footerMeta}>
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
                  styles.cancelButton,
                  { opacity: nextLoading ? 0.45 : pressed ? 0.5 : 1 },
                ]}
              >
                <AppText variant="bodyMedium" color="primary">
                  Skip this step
                </AppText>
              </Pressable>
            ) : (
              <View style={styles.footerCenter} />
            )}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cancel and close profile editing"
              hitSlop={8}
              disabled={nextLoading}
              onPress={handleCancel}
              style={({ pressed }) => [
                styles.cancelButton,
                { opacity: nextLoading ? 0.45 : pressed ? 0.5 : 1 },
              ]}
            >
              <AppText variant="bodyMedium" color="textMuted">
                Cancel and exit
              </AppText>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
