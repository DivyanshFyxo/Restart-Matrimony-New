import Ionicons from "@expo/vector-icons/Ionicons";
import { memo, useEffect, useMemo, type ReactNode } from "react";
import {
  Animated,
  Easing,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { PressableOpacity } from "@/components/ui/PressableOpacity";

import { ProgressRing } from "@/components/home/ProgressRing";
import {
  HeartPieces,
  MeterJourney,
  readinessOf,
} from "@/components/restart-meter";
import { AppText } from "@/components/ui/AppText";
import type { IconName } from "@/components/ui/IconButton";
import { useAssessmentProgress } from "@/api/profile/hooks/useProfile";
import { useAppTheme, useThemedStyles } from "@/theme/useAppTheme";
import type {
  ProfileSectionId,
  ProfileStrength,
} from "@/utils/profileStrength";

import { StrengthSectionRow } from "./StrengthSectionRow";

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
  strength: ProfileStrength;
  /** Opens one section in the editor. */
  onOpenSection: (section: ProfileSectionId) => void;
  /** Opens the overview of all sections. */
  onViewAll: () => void;
};

/** How many unfinished sections the card lists before "View all". */
const MAX_NEXT_SECTIONS = 2;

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

/** Completion ring, one bar per section, and the sections to finish next. */
export const ProfileCompletionCard = memo(function ProfileCompletionCard({
  strength,
  onOpenSection,
  onViewAll,
}: ProfileCompletionCardProps) {
  const t = useAppTheme();
  const { percent, sections } = strength;
  const stage = completionStage(percent);
  const unfinished = sections
    .filter((section) => !section.complete)
    .slice(0, MAX_NEXT_SECTIONS);

  const styles = useThemedStyles((th) => ({
    shadow: {
      borderRadius: th.radii.xl,
      backgroundColor: th.colors.card,
      ...th.shadows.sm,
    },
    card: {
      padding: th.spacing.lg,
      borderRadius: th.radii.xl,
      borderWidth: th.hairline,
      borderColor: th.colors.cardBorder,
    },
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
      fontSize: th.fs(15),
    },
    pill: {
      borderRadius: th.radii.pill,
      borderWidth: 1,
      paddingHorizontal: th.spacing.sm,
      paddingVertical: 2,
      backgroundColor: th.colors.surface,
    },
    pillText: { fontFamily: "Poppins_600SemiBold", fontSize: th.fs(10) },
    bars: {
      flexDirection: "row",
      gap: th.spacing.xs,
      marginTop: th.spacing.lg,
      marginBottom: th.spacing.xs,
    },
    bar: {
      flex: 1,
      height: th.ms(5),
      borderRadius: th.radii.pill,
      overflow: "hidden",
      backgroundColor: th.colors.border,
    },
    viewAll: {
      minHeight: 44,
      alignItems: "center",
      justifyContent: "center",
      borderTopWidth: th.hairline,
      borderTopColor: th.colors.cardBorder,
      marginBottom: -th.spacing.sm,
    },
  }));

  return (
    <FadeIn delay={80} style={styles.shadow}>
      <View style={styles.card}>
        <View style={styles.row}>
          <ProgressRing value={percent} size={t.ms(58)} strokeWidth={t.ms(5)} />
          <View style={styles.texts}>
            <View style={styles.titleRow}>
              <AppText
                style={styles.title}
                maxFontSizeMultiplier={t.maxFontScale}
              >
                Profile strength
              </AppText>
              <View style={[styles.pill, { borderColor: stage.color }]}>
                <AppText style={styles.pillText}>{stage.label}</AppText>
              </View>
            </View>
            <AppText
              variant="caption"
              color="textMuted"
              maxFontSizeMultiplier={t.maxFontScale}
            >
              {stage.hint}
            </AppText>
          </View>
        </View>
        {/* 
        <View
          style={styles.bars}
          importantForAccessibility="no-hide-descendants"
        >
          {sections.map((section) => (
            <View key={section.id} style={styles.bar}>
              <View
                style={{
                  width: `${section.percent}%`,
                  height: "100%",
                  backgroundColor: section.complete
                    ? t.colors.success
                    : t.colors.primary,
                }}
              />
            </View>
          ))}
        </View>
 */}
        {unfinished.map((section) => (
          <StrengthSectionRow
            key={section.id}
            section={section}
            onPress={() => onOpenSection(section.id)}
          />
        ))}

        <PressableOpacity
          onPress={onViewAll}
          accessibilityRole="button"
          style={styles.viewAll}
        >
          <AppText variant="bodyMedium" color="primary">
            View all sections
          </AppText>
        </PressableOpacity>
      </View>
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

/** Restart Meter: readiness score when assessed, invitation otherwise. */
export const ProfileRestartMeter = memo(function ProfileRestartMeter({
  score,
  level,
  assessed,
  onPress,
}: ProfileRestartMeterProps) {
  const { spacing, radii, ms, isDark } = useAppTheme();
  const safeScore = clamp(Math.round(score ?? 0), 0, 100);
  const readiness = readinessOf(safeScore, level);
  const progressQuery = useAssessmentProgress();
  const answered = progressQuery.data?.answered ?? 0;
  const total = progressQuery.data?.total ?? 0;

  const line = assessed
    ? readiness.desc
    : answered > 0
      ? `${answered}${total ? ` of ${total}` : ""} questions answered. Pick up where you left off.`
      : "A few questions about how ready you are for a new chapter.";

  return (
    <PressableOpacity
      onPress={onPress}
      accessibilityRole="button"
      pressedOpacity={0.85}
      accessibilityLabel={
        assessed
          ? `Restart Meter. ${readiness.title}, ${safeScore}%. See your strengths.`
          : `Restart Meter. ${line}`
      }
      style={{
        gap: spacing.md,
        padding: spacing.lg,
        borderRadius: radii.xl,
        backgroundColor: isDark ? "#5A2BC0" : "#6D2FE0",
      }}
    >
      <View
        style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}
      >
        <View style={{ flex: 1, gap: spacing.xs }}>
          <AppText variant="label" style={{ color: "#E4D6FF" }}>
            Restart Meter
          </AppText>
          <AppText variant="h2" color="textInverse">
            {assessed ? readiness.title : "Are you ready to start again?"}
          </AppText>
          <AppText variant="caption" color="textInverse">
            {line}
          </AppText>
        </View>
        <View
          style={{
            width: ms(104),
            height: ms(104),
            alignItems: "center",
            justifyContent: "center",
            paddingTop: ms(5),
            borderRadius: ms(52),
            backgroundColor: "#fff",
          }}
        >
          <HeartPieces
            score={assessed ? safeScore : total ? (answered / total) * 100 : 0}
            width={ms(72)}
            emptyColor="#F0E8FF"
          />
        </View>
      </View>

      {assessed ? (
        <MeterJourney
          compact
          score={safeScore}
          level={readiness.id}
          colors={{
            fill: "#FD595C",
            track: "rgba(255,255,255,0.25)",
            bubble: "#fff",
            bubbleText: "#5A22C8",
            text: "#fff",
            textMuted: "#E4D6FF",
          }}
        />
      ) : null}

      <View
        style={{
          alignItems: "center",
          paddingVertical: spacing.md,
          borderRadius: radii.pill,
          backgroundColor: "#fff",
        }}
      >
        <AppText variant="label" style={{ color: "#1A1A1A" }}>
          {assessed
            ? "What are my strengths?"
            : answered > 0
              ? "Continue"
              : "Start"}
        </AppText>
      </View>
    </PressableOpacity>
  );
});
