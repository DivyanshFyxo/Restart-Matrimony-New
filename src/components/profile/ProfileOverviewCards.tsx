import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { memo, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Animated,
  Easing,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { PressableOpacity } from "@/components/ui/PressableOpacity";

import { ProgressRing } from "@/components/home/ProgressRing";
import { AppText } from "@/components/ui/AppText";
import type { IconName } from "@/components/ui/IconButton";
import { useAssessmentProgress } from "@/api/profile/hooks/useProfile";
import { useAppTheme, useThemedStyles } from "@/theme/useAppTheme";

/* ────────────────────────────────────────────────────────────────────────────
 * Shared helpers (all animations run on the native thread)
 * ──────────────────────────────────────────────────────────────────────────── */

const clamp = (v: number, min: number, max: number) =>
  Math.min(Math.max(v, min), max);

const trimZero = (n: number) => n.toFixed(1).replace(/\.0$/, "");

/** 950 -> "950", 1200 -> "1.2k", 2000 -> "2k", 1500000 -> "1.5M" */
function formatCount(n: number): string {
  if (n >= 1_000_000) return `${trimZero(n / 1_000_000)}M`;
  if (n >= 1_000) return `${trimZero(n / 1_000)}k`;
  return String(n);
}

const LEVEL = {
  low: "#F87171",
  medium: "#FBBF24",
  high: "#34D399",
} as const;

/** Fades and slides a block in once, when it first appears. */
const FadeIn = memo(function FadeIn({
  delay = 0,
  style,
  children,
}: {
  delay?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const progress = useMemo(() => new Animated.Value(0), []);

  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: 380,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [progress, delay]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress,
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [12, 0],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
});

/** Pulsing placeholder used while numbers load. */
const PulseBlock = memo(function PulseBlock({
  width,
  height,
  radius,
}: {
  width: number;
  height: number;
  radius: number;
}) {
  const { colors } = useAppTheme();
  const opacity = useMemo(() => new Animated.Value(0.45), []);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 700,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={{
        width,
        height,
        borderRadius: radius,
        backgroundColor: colors.skeleton,
        opacity,
      }}
    />
  );
});

/**
 * Progress bar that fills smoothly. The fill is moved with `translateX`
 * (not by changing its width), so it stays on the native thread.
 */
const AnimatedBar = memo(function AnimatedBar({
  progress,
  height,
  trackColor,
  fillColors,
  thumbColor,
}: {
  /** 0–100 */
  progress: number;
  height: number;
  trackColor: string;
  fillColors: [string, string];
  /** Shows a round marker at the end of the fill when set. */
  thumbColor?: string;
}) {
  const [width, setWidth] = useState(0);
  const value = useMemo(() => new Animated.Value(0), []);
  const thumb = height + 8;

  useEffect(() => {
    Animated.timing(value, {
      toValue: clamp(progress, 0, 100) / 100,
      duration: 800,
      delay: 150,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [progress, value]);

  const fillX = useMemo(
    () => value.interpolate({ inputRange: [0, 1], outputRange: [-width, 0] }),
    [value, width],
  );
  const thumbX = useMemo(
    () =>
      value.interpolate({
        inputRange: [0, 1],
        outputRange: [0, Math.max(width - thumb, 0)],
      }),
    [value, width, thumb],
  );

  const onLayout = (e: LayoutChangeEvent) =>
    setWidth(e.nativeEvent.layout.width);

  return (
    <View
      onLayout={onLayout}
      style={{ height: thumbColor ? thumb : height, justifyContent: "center" }}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(progress) }}
    >
      <View
        style={{
          height,
          borderRadius: height,
          backgroundColor: trackColor,
          overflow: "hidden",
        }}
      >
        {width > 0 && (
          <Animated.View
            style={{ width, height, transform: [{ translateX: fillX }] }}
          >
            <LinearGradient
              colors={fillColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ flex: 1 }}
            />
          </Animated.View>
        )}
      </View>
      {thumbColor && width > 0 && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            width: thumb,
            height: thumb,
            borderRadius: thumb / 2,
            backgroundColor: "#fff",
            borderWidth: 3,
            borderColor: thumbColor,
            transform: [{ translateX: thumbX }],
          }}
        />
      )}
    </View>
  );
});

/* ────────────────────────────────────────────────────────────────────────────
 * 1. Stats bar
 * ──────────────────────────────────────────────────────────────────────────── */

export type ProfileStatItem = {
  icon: IconName;
  label: string;
  value: number;
  color: string;
};

type ProfileStatsBarProps = {
  items: ProfileStatItem[];
  loading: boolean;
};

/** The three-up counter strip that floats over the cover photo. */
export const ProfileStatsBar = memo(function ProfileStatsBar({
  items,
  loading,
}: ProfileStatsBarProps) {
  const t = useAppTheme();
  const styles = useThemedStyles((th) => ({
    shadow: {
      borderRadius: th.radii.xl,
      backgroundColor: th.colors.card,
      ...th.shadows.md,
    },
    card: {
      flexDirection: "row",
      borderRadius: th.radii.xl,
      borderWidth: th.hairline,
      borderColor: th.colors.cardBorder,
      overflow: "hidden",
    },
    cell: {
      flex: 1,
      alignItems: "center",
      gap: th.ms(3),
      paddingVertical: th.spacing.md + 2,
      paddingHorizontal: th.spacing.xs,
    },
    badge: {
      width: th.ms(34),
      height: th.ms(34),
      borderRadius: th.ms(17),
      borderWidth: 1,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: th.ms(2),
    },
    value: {
      fontFamily: "Poppins_700Bold",
      fontSize: th.fs(18),
      lineHeight: Math.round(th.fs(18) * 1.3),
      color: th.colors.text,
      fontVariant: ["tabular-nums"],
    },
    label: {
      fontFamily: "Poppins_400Regular",
      fontSize: th.fs(10.5),
      color: th.colors.textMuted,
    },
  }));

  return (
    <FadeIn style={styles.shadow}>
      <View style={styles.card}>
        {items.map((item, index) => (
          <View
            key={item.label}
            accessible
            accessibilityLabel={`${item.value} ${item.label}`}
            style={[
              styles.cell,
              index > 0 && {
                borderLeftWidth: t.hairline,
                borderLeftColor: t.colors.cardBorder,
              },
            ]}
          >
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: item.color + "16",
                  borderColor: item.color + "30",
                },
              ]}
            >
              <Ionicons
                name={item.icon}
                size={t.iconSizes.sm}
                color={item.color}
              />
            </View>
            {loading ? (
              <PulseBlock
                width={t.ms(28)}
                height={t.ms(20)}
                radius={t.radii.xs}
              />
            ) : (
              <AppText
                style={styles.value}
                maxFontSizeMultiplier={t.maxFontScale}
              >
                {formatCount(item.value)}
              </AppText>
            )}
            <AppText
              style={styles.label}
              numberOfLines={1}
              maxFontSizeMultiplier={t.maxFontScale}
            >
              {item.label}
            </AppText>
          </View>
        ))}
      </View>
    </FadeIn>
  );
});

/* ────────────────────────────────────────────────────────────────────────────
 * 2. Profile completion card
 * ──────────────────────────────────────────────────────────────────────────── */

type ProfileCompletionCardProps = {
  /** 0–100 */
  value: number;
  onPress: () => void;
  missing?: string[];
};

function completionStage(value: number) {
  if (value >= 100) {
    return {
      label: "Complete",
      color: LEVEL.high,
      hint: "Great job! Your profile is fully complete.",
    };
  }
  if (value >= 75) {
    return {
      label: "Standout",
      color: LEVEL.high,
      hint: "Almost there — a couple of details left.",
    };
  }
  if (value >= 40) {
    return {
      label: "Looking good",
      color: LEVEL.medium,
      hint: "Add more details to stand out to better matches.",
    };
  }
  return {
    label: "Getting started",
    color: LEVEL.low,
    hint: "Complete your profile to unlock better matches.",
  };
}

/** Completion ring with a nudge to finish the remaining details. */
export const ProfileCompletionCard = memo(function ProfileCompletionCard({
  value,
  onPress,
  missing,
}: ProfileCompletionCardProps) {
  const t = useAppTheme();
  const safeValue = clamp(Math.round(value), 0, 100);
  const stage = completionStage(safeValue);
  const done = safeValue >= 100;
  const hints = (missing ?? []).slice(0, 3);
  const extra = Math.max((missing?.length ?? 0) - hints.length, 0);

  const styles = useThemedStyles((th) => ({
    shadow: {
      borderRadius: th.radii.xl,
      backgroundColor: th.colors.card,
      ...th.shadows.sm,
    },
    card: {
      borderRadius: th.radii.xl,
      borderWidth: th.hairline,
      borderColor: th.colors.cardBorder,
      overflow: "hidden",
    },
    accent: { height: th.ms(3) },
    body: { padding: th.spacing.md + 2, gap: th.spacing.md },
    row: { flexDirection: "row", alignItems: "center", gap: th.spacing.md },
    texts: { flex: 1, gap: th.ms(3) },
    titleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: th.spacing.sm,
      flexWrap: "wrap",
    },
    title: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: th.fs(14.5),
      color: th.colors.text,
    },
    pill: {
      borderRadius: th.radii.pill,
      borderWidth: 1,
      paddingHorizontal: th.spacing.sm,
      paddingVertical: 2,
    },
    pillText: { fontFamily: "Poppins_600SemiBold", fontSize: th.fs(10) },
    hint: {
      fontFamily: "Poppins_400Regular",
      fontSize: th.fs(12),
      lineHeight: Math.round(th.fs(12) * 1.4),
      color: th.colors.textMuted,
    },
    go: {
      width: Math.max(th.ms(34), 34),
      height: Math.max(th.ms(34), 34),
      borderRadius: 17,
      backgroundColor: th.colors.primary + "16",
      alignItems: "center",
      justifyContent: "center",
    },
    chips: { flexDirection: "row", flexWrap: "wrap", gap: th.spacing.sm },
    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: th.spacing.xs,
      backgroundColor: th.colors.surface,
      borderWidth: th.hairline,
      borderColor: th.colors.cardBorder,
      borderRadius: th.radii.pill,
      paddingHorizontal: th.spacing.md,
      paddingVertical: th.spacing.xs + 1,
    },
    chipText: {
      fontFamily: "Poppins_500Medium",
      fontSize: th.fs(11.5),
      color: th.colors.text,
    },
  }));

  return (
    <FadeIn delay={80} style={styles.shadow}>
      <PressableOpacity
        onPress={onPress}
        accessibilityRole="button"
        pressedOpacity={0.88}
        style={styles.card}
        accessibilityLabel={
          done
            ? "Profile is 100% complete. Open profile editor."
            : `Profile ${safeValue}% complete. Complete your profile.`
        }
      >
        <View style={styles.body}>
          <View style={styles.row}>
            <ProgressRing
              value={safeValue}
              size={t.ms(58)}
              strokeWidth={t.ms(5)}
            />
            <View style={styles.texts}>
              <View style={styles.titleRow}>
                <AppText
                  style={styles.title}
                  maxFontSizeMultiplier={t.maxFontScale}
                >
                  Profile strength
                </AppText>
                <View
                  style={[
                    styles.pill,
                    {
                      backgroundColor: stage.color + "1F",
                      borderColor: stage.color + "66",
                    },
                  ]}
                >
                  <AppText style={[styles.pillText, { color: stage.color }]}>
                    {stage.label}
                  </AppText>
                </View>
              </View>
              <AppText
                style={styles.hint}
                numberOfLines={2}
                maxFontSizeMultiplier={t.maxFontScale}
              >
                {stage.hint}
              </AppText>
            </View>
            <View style={styles.go}>
              <Ionicons
                name={done ? "checkmark" : "chevron-forward"}
                size={t.iconSizes.sm}
                color={done ? LEVEL.high : t.colors.primary}
              />
            </View>
          </View>

          {hints.length > 0 && !done && (
            <View style={styles.chips}>
              {hints.map((name) => (
                <View key={name} style={styles.chip}>
                  <Ionicons
                    name="add-circle-outline"
                    size={t.iconSizes.xs}
                    color={t.colors.primary}
                  />
                  <AppText style={styles.chipText}>{name}</AppText>
                </View>
              ))}
              {extra > 0 && (
                <View style={styles.chip}>
                  <AppText style={styles.chipText}>+{extra} more</AppText>
                </View>
              )}
            </View>
          )}
        </View>
      </PressableOpacity>
    </FadeIn>
  );
});

/* ────────────────────────────────────────────────────────────────────────────
 * 3. Restart Meter
 * ──────────────────────────────────────────────────────────────────────────── */

type ProfileRestartMeterProps = {
  score?: number;
  level?: string;
  assessed: boolean;
  onPress: () => void;
};

function levelInfo(level: string | undefined, isDark: boolean) {
  // Slightly deeper tones in light mode so the small pill text stays readable
  // on the lavender banner.
  const tone = isDark
    ? { low: LEVEL.low, medium: LEVEL.medium, high: LEVEL.high }
    : { low: "#DC2626", medium: "#B45309", high: "#047857" };

  switch (level) {
    case "high":
      return {
        label: "High readiness",
        color: tone.high,
        tip: "You seem ready to open your heart again. Take it at your own pace.",
      };
    case "medium":
      return {
        label: "Medium readiness",
        color: tone.medium,
        tip: "You are getting there. Retake the assessment anytime to see how you grow.",
      };
    case "low":
      return {
        label: "Low readiness",
        color: tone.low,
        tip: "Take your time. Healing is not a race, and you can retake this whenever you like.",
      };
    default:
      return null;
  }
}

/** Restart Meter: readiness score when assessed, invitation otherwise. */
export const ProfileRestartMeter = memo(function ProfileRestartMeter({
  score,
  level,
  assessed,
  onPress,
}: ProfileRestartMeterProps) {
  const t = useAppTheme();
  const info = levelInfo(level, t.isDark);
  const safeScore = clamp(Math.round(score ?? 0), 0, 100);

  // Anyone who has answered at least one question is "retaking" (or
  // continuing) the assessment, even while the meter itself is still locked.
  const progressQuery = useAssessmentProgress();
  const answered = progressQuery.data?.answered ?? 0;
  const totalQuestions = progressQuery.data?.total ?? 0;
  const hasProgress = answered > 0;

  const accent = info?.color ?? (t.isDark ? "#A78BFA" : t.colors.accent);

  // The banner is a deep plum gradient in dark mode and a soft lavender one in
  // light mode, so every foreground colour has to be picked per theme.
  const ink = t.isDark ? "#FFFFFF" : t.colors.text;
  const inkMuted = t.isDark ? "rgba(255,255,255,0.58)" : t.colors.textMuted;
  const inkSoft = t.isDark ? "rgba(255,255,255,0.72)" : "#5C5470";
  const ctaBg = t.isDark ? "#FFFFFF" : t.colors.accent;
  const ctaInk = t.isDark ? "#3B1F6E" : "#FFFFFF";
  const trackColor = t.isDark
    ? "rgba(255,255,255,0.14)"
    : "rgba(137,68,255,0.16)";
  const gradient: [string, string, string] = t.isDark
    ? ["#150D26", "#241341", "#3B1F6E"]
    : ["#F8F4FF", "#F0E8FF", "#E5D8FF"];

  const styles = useThemedStyles((th) => ({
    shadow: {
      borderRadius: th.radii.xl,
      backgroundColor: gradient[0],
      ...th.shadows.md,
    },
    card: { borderRadius: th.radii.xl, overflow: "hidden" },
    inner: {
      padding: th.spacing.lg,
      gap: th.spacing.md + 2,
      borderWidth: 1,
      borderColor: th.isDark
        ? "rgba(255,255,255,0.10)"
        : "rgba(137,68,255,0.16)",
      borderRadius: th.radii.xl,
    },
    glowA: {
      position: "absolute",
      width: th.ms(170),
      height: th.ms(170),
      borderRadius: th.ms(85),
      top: -th.ms(70),
      right: -th.ms(50),
      backgroundColor: "rgba(137,68,255,0.22)",
    },
    glowB: {
      position: "absolute",
      width: th.ms(120),
      height: th.ms(120),
      borderRadius: th.ms(60),
      bottom: -th.ms(50),
      left: -th.ms(30),
      backgroundColor: "rgba(253,89,92,0.12)",
    },
    top: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    topLeft: {
      flexDirection: "row",
      alignItems: "center",
      gap: th.spacing.sm + 2,
      flexShrink: 1,
    },
    iconRing: {
      width: th.ms(40),
      height: th.ms(40),
      borderRadius: th.ms(20),
      backgroundColor: th.isDark
        ? "rgba(137,68,255,0.28)"
        : "rgba(137,68,255,0.12)",
      borderWidth: 1,
      borderColor: th.isDark
        ? "rgba(174,134,255,0.5)"
        : "rgba(137,68,255,0.28)",
      alignItems: "center",
      justifyContent: "center",
    },
    title: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: th.fs(15),
      color: ink,
    },
    subtitle: {
      fontFamily: "Poppins_400Regular",
      fontSize: th.fs(10.5),
      color: inkMuted,
    },
    aiPill: {
      backgroundColor: th.isDark
        ? "rgba(255,255,255,0.12)"
        : "rgba(137,68,255,0.10)",
      borderRadius: th.radii.pill,
      paddingHorizontal: th.spacing.sm,
      paddingVertical: 3,
      borderWidth: 1,
      borderColor: th.isDark
        ? "rgba(255,255,255,0.18)"
        : "rgba(137,68,255,0.18)",
    },
    aiText: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: th.fs(9.5),
      letterSpacing: 0.6,
      color: th.isDark ? "rgba(255,255,255,0.85)" : th.colors.accent,
    },
    scoreRow: {
      flexDirection: "row",
      alignItems: "flex-end",
      flexWrap: "wrap",
      gap: th.spacing.sm,
    },
    score: {
      fontFamily: "Poppins_700Bold",
      fontSize: th.fs(42),
      lineHeight: Math.round(th.fs(42) * 1.1),
      color: ink,
      fontVariant: ["tabular-nums"],
    },
    outOf: {
      fontFamily: "Poppins_400Regular",
      fontSize: th.fs(12),
      color: inkMuted,
      marginBottom: th.ms(8),
    },
    levelPill: {
      marginBottom: th.ms(7),
      borderRadius: th.radii.pill,
      borderWidth: 1,
      paddingHorizontal: th.spacing.sm,
      paddingVertical: 3,
    },
    levelText: { fontFamily: "Poppins_600SemiBold", fontSize: th.fs(10.5) },
    tip: {
      fontFamily: "Poppins_400Regular",
      fontSize: th.fs(12),
      lineHeight: Math.round(th.fs(12) * 1.5),
      color: inkSoft,
    },
    scale: { flexDirection: "row", justifyContent: "space-between" },
    scaleText: {
      fontFamily: "Poppins_400Regular",
      fontSize: th.fs(10),
      color: th.isDark ? "rgba(255,255,255,0.45)" : th.colors.textMuted,
    },
    cta: {
      alignSelf: "flex-start",
      minHeight: th.minTouchTarget - 4,
      flexDirection: "row",
      alignItems: "center",
      gap: th.spacing.xs + 2,
      backgroundColor: ctaBg,
      borderRadius: th.radii.pill,
      paddingHorizontal: th.spacing.lg,
    },
    ctaText: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: th.fs(12.5),
      color: ctaInk,
    },
  }));

  return (
    <FadeIn delay={160} style={styles.shadow}>
      <PressableOpacity
        onPress={onPress}
        accessibilityRole="button"
        pressedOpacity={0.92}
        style={styles.card}
        accessibilityLabel={
          assessed
            ? `Restart Meter score ${safeScore} out of 100. Retake assessment.`
            : hasProgress
              ? "Restart Meter. Continue or retake your assessment."
              : "Restart Meter. Start readiness assessment."
        }
      >
        <LinearGradient
          colors={gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.inner}
        >
          {/* <View style={styles.glowA} pointerEvents="none" />
          <View style={styles.glowB} pointerEvents="none" /> */}

          <View style={styles.top}>
            <View style={styles.topLeft}>
              <View style={styles.iconRing}>
                <Ionicons
                  name="flash"
                  size={t.iconSizes.md - 4}
                  color={t.isDark ? "#C4A5FF" : t.colors.accent}
                />
              </View>
              <View>
                <AppText
                  style={styles.title}
                  maxFontSizeMultiplier={t.maxFontScale}
                >
                  Restart Meter
                </AppText>
                <AppText style={styles.subtitle}>
                  AI readiness assessment
                </AppText>
              </View>
            </View>
            <View style={styles.aiPill}>
              <AppText style={styles.aiText}>AI</AppText>
            </View>
          </View>

          {assessed ? (
            <>
              <View style={styles.scoreRow}>
                <AppText style={styles.score} maxFontSizeMultiplier={1.15}>
                  {safeScore}
                </AppText>
                <AppText style={styles.outOf}>/ 100</AppText>
                {info && (
                  <View
                    style={[
                      styles.levelPill,
                      {
                        backgroundColor: info.color + "22",
                        borderColor: info.color + "66",
                      },
                    ]}
                  >
                    <AppText style={[styles.levelText, { color: info.color }]}>
                      {info.label}
                    </AppText>
                  </View>
                )}
              </View>

              <View>
                <AnimatedBar
                  progress={safeScore}
                  height={t.ms(7)}
                  trackColor={trackColor}
                  fillColors={["#8944FF", accent]}
                  thumbColor={accent}
                />
                <View style={styles.scale}>
                  <AppText style={styles.scaleText}>0</AppText>
                  <AppText style={styles.scaleText}>100</AppText>
                </View>
              </View>

              {info && <AppText style={styles.tip}>{info.tip}</AppText>}
            </>
          ) : (
            <AppText style={styles.tip}>
              {hasProgress
                ? `You've answered ${answered}${totalQuestions ? ` of ${totalQuestions}` : ""} questions. Finish the assessment to see your readiness score.`
                : "A short questionnaire that helps us understand how ready you are for a new chapter."}
            </AppText>
          )}

          {/* CTA button: hidden when the assessment is fully complete. */}

          {!assessed && (
            <View style={styles.cta}>
              <Ionicons
                name={hasProgress ? "play-circle-outline" : "sparkles-outline"}
                size={t.iconSizes.xs + 1}
                color={ctaInk}
              />
              <AppText style={styles.ctaText}>
                {hasProgress ? "Continue assessment" : "Start assessment"}
              </AppText>
              <Ionicons
                name="arrow-forward"
                size={t.iconSizes.xs + 1}
                color={ctaInk}
              />
            </View>
          )}
        </LinearGradient>
      </PressableOpacity>
    </FadeIn>
  );
});
