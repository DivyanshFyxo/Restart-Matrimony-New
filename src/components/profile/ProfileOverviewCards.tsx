import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Animated,
  Easing,
  Pressable,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { ProgressRing } from "@/components/home/ProgressRing";
import { AppText } from "@/components/ui/AppText";
import type { IconName } from "@/components/ui/IconButton";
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
  const progress = useRef(new Animated.Value(0)).current;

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
  const opacity = useRef(new Animated.Value(0.45)).current;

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
  const value = useRef(new Animated.Value(0)).current;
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
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={
          done
            ? "Profile is 100% complete. Open profile editor."
            : `Profile ${safeValue}% complete. Complete your profile.`
        }
        style={({ pressed }) => [styles.card, { opacity: pressed ? 0.88 : 1 }]}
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
      </Pressable>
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

function levelInfo(level?: string) {
  switch (level) {
    case "high":
      return {
        label: "High readiness",
        color: LEVEL.high,
        tip: "You seem ready to open your heart again. Take it at your own pace.",
      };
    case "medium":
      return {
        label: "Medium readiness",
        color: LEVEL.medium,
        tip: "You are getting there. Retake the assessment anytime to see how you grow.",
      };
    case "low":
      return {
        label: "Low readiness",
        color: LEVEL.low,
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
  const info = levelInfo(level);
  const safeScore = clamp(Math.round(score ?? 0), 0, 100);
  const accent = info?.color ?? "#A78BFA";

  const styles = useThemedStyles((th) => ({
    shadow: {
      borderRadius: th.radii.xl,
      backgroundColor: "#150D26",
      ...th.shadows.md,
    },
    card: { borderRadius: th.radii.xl, overflow: "hidden" },
    inner: { padding: th.spacing.lg, gap: th.spacing.md + 2 },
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
      backgroundColor: "rgba(137,68,255,0.28)",
      borderWidth: 1,
      borderColor: "rgba(174,134,255,0.5)",
      alignItems: "center",
      justifyContent: "center",
    },
    title: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: th.fs(15),
      color: "#fff",
    },
    subtitle: {
      fontFamily: "Poppins_400Regular",
      fontSize: th.fs(10.5),
      color: "rgba(255,255,255,0.58)",
    },
    aiPill: {
      backgroundColor: "rgba(255,255,255,0.12)",
      borderRadius: th.radii.pill,
      paddingHorizontal: th.spacing.sm,
      paddingVertical: 3,
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.18)",
    },
    aiText: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: th.fs(9.5),
      letterSpacing: 0.6,
      color: "rgba(255,255,255,0.85)",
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
      color: "#fff",
      fontVariant: ["tabular-nums"],
    },
    outOf: {
      fontFamily: "Poppins_400Regular",
      fontSize: th.fs(12),
      color: "rgba(255,255,255,0.58)",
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
      color: "rgba(255,255,255,0.72)",
    },
    scale: { flexDirection: "row", justifyContent: "space-between" },
    scaleText: {
      fontFamily: "Poppins_400Regular",
      fontSize: th.fs(10),
      color: "rgba(255,255,255,0.45)",
    },
    cta: {
      alignSelf: "flex-start",
      minHeight: th.minTouchTarget - 4,
      flexDirection: "row",
      alignItems: "center",
      gap: th.spacing.xs + 2,
      backgroundColor: "#fff",
      borderRadius: th.radii.pill,
      paddingHorizontal: th.spacing.lg,
    },
    ctaText: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: th.fs(12.5),
      color: "#3B1F6E",
    },
  }));

  return (
    <FadeIn delay={160} style={styles.shadow}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={
          assessed
            ? `Restart Meter score ${safeScore} out of 100. Retake assessment.`
            : "Restart Meter. Start readiness assessment."
        }
        style={({ pressed }) => [styles.card, { opacity: pressed ? 0.92 : 1 }]}
      >
        <LinearGradient
          colors={["#150D26", "#241341", "#3B1F6E"]}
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
                  color="#C4A5FF"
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
                  trackColor="rgba(255,255,255,0.14)"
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
              A short questionnaire that helps us understand how ready you are
              for a new chapter.
            </AppText>
          )}

          {/* Looks like a button; the whole card is the real touch target. */}
          <View style={styles.cta}>
            <Ionicons
              name={assessed ? "refresh-outline" : "sparkles-outline"}
              size={t.iconSizes.xs + 1}
              color="#3B1F6E"
            />
            <AppText style={styles.ctaText}>
              {assessed ? "Retake assessment" : "Start assessment"}
            </AppText>
            <Ionicons
              name="arrow-forward"
              size={t.iconSizes.xs + 1}
              color="#3B1F6E"
            />
          </View>
        </LinearGradient>
      </Pressable>
    </FadeIn>
  );
});
