import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useCallback, useEffect } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  View,
  useWindowDimensions,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";

import { useRestartMeter } from "@/api/profile/hooks/useProfile";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme, useThemedStyles } from "@/theme/useAppTheme";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

const LEVEL_INFO = {
  high: {
    label: "High Readiness",
    color: "#4ADE80",
    desc: "You seem ready to open your heart again. Take it at your own pace.",
  },
  medium: {
    label: "Medium Readiness",
    color: "#FBBF24",
    desc: "You are getting there. Retake the assessment anytime to track your growth.",
  },
  low: {
    label: "Low Readiness",
    color: "#F87171",
    desc: "Take your time. Healing is not a race, and you can retake this whenever you like.",
  },
} as const;

type ReadinessLevel = keyof typeof LEVEL_INFO;

const DIMENSION_LABELS: Record<string, string> = {
  emotional_readiness: "Emotional",
  trust_readiness: "Trust",
  communication: "Communication",
  self_awareness: "Self-Awareness",
  conflict_resolution: "Conflict Resolution",
  vulnerability: "Vulnerability",
  commitment_readiness: "Commitment",
  social_readiness: "Social",
};

function friendlyDimLabel(key: string): string {
  return (
    DIMENSION_LABELS[key] ??
    key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

// ─── Animated SVG Arc Gauge ───────────────────────────────────────────────────

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface ArcGaugeProps {
  score: number; // 0–100
  color: string;
  size: number;
}

function ArcGauge({ score, color, size }: ArcGaugeProps) {
  const radius = (size - 24) / 2;
  const circumference = 2 * Math.PI * radius;
  const arcLength = circumference * 0.75; // 270° arc
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(clamp(score, 0, 100) / 100, {
      duration: 1200,
      easing: Easing.out(Easing.cubic),
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [score]);

  const animatedProps = useAnimatedProps(() => {
    "worklet";
    const filled = arcLength * progress.value;
    const gap = arcLength - filled;
    return {
      strokeDasharray: `${filled} ${gap + circumference * 0.25}`,
    };
  });

  const cx = size / 2;
  const cy = size / 2;

  return (
    // Rotate so the arc starts bottom-left and sweeps clockwise to bottom-right
    <Svg width={size} height={size} style={{ transform: [{ rotate: "135deg" }] }}>
      <Circle
        cx={cx}
        cy={cy}
        r={radius}
        stroke="rgba(255,255,255,0.12)"
        strokeWidth={14}
        fill="none"
        strokeDasharray={`${arcLength} ${circumference - arcLength}`}
        strokeLinecap="round"
      />
      <AnimatedCircle
        cx={cx}
        cy={cy}
        r={radius}
        stroke={color}
        strokeWidth={14}
        fill="none"
        animatedProps={animatedProps}
        strokeLinecap="round"
      />
    </Svg>
  );
}

// ─── Dimension Bar ────────────────────────────────────────────────────────────

interface DimBarProps {
  label: string;
  value: number; // 0–100
  color: string;
}

function DimBar({ label, value, color }: DimBarProps) {
  const t = useAppTheme();
  const widthPct = useSharedValue(0);

  useEffect(() => {
    widthPct.value = withTiming(clamp(value, 0, 100), {
      duration: 800,
      easing: Easing.out(Easing.cubic),
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const animStyle = useAnimatedProps(
    () => ({ width: `${widthPct.value}%` as `${number}%` }),
  );

  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <AppText
          style={{
            fontFamily: "Poppins_400Regular",
            fontSize: t.fs(12),
            color: "rgba(255,255,255,0.72)",
          }}
        >
          {label}
        </AppText>
        <AppText
          style={{
            fontFamily: "Poppins_600SemiBold",
            fontSize: t.fs(12),
            color,
          }}
        >
          {Math.round(value)}%
        </AppText>
      </View>
      <View
        style={{
          height: 6,
          borderRadius: 3,
          backgroundColor: "rgba(255,255,255,0.1)",
          overflow: "hidden",
        }}
      >
        <Animated.View
          style={[{ height: "100%", borderRadius: 3, backgroundColor: color }, animStyle]}
        />
      </View>
    </View>
  );
}

// ─── Loading Skeleton ─────────────────────────────────────────────────────────

function SkeletonBlock({
  width,
  height,
  style,
}: {
  width: number | string;
  height: number;
  style?: object;
}) {
  return (
    <View
      style={[
        { width, height, borderRadius: 8, backgroundColor: "rgba(255,255,255,0.08)" },
        style,
      ]}
    />
  );
}

function LoadingSkeleton() {
  const t = useAppTheme();
  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        paddingHorizontal: t.spacing.lg,
        gap: t.spacing.xl,
      }}
    >
      <SkeletonBlock
        width={180}
        height={180}
        style={{ borderRadius: 90, marginTop: t.spacing.xl }}
      />
      <SkeletonBlock width={120} height={28} />
      <SkeletonBlock width="100%" height={80} style={{ borderRadius: 16 }} />
      <View style={{ width: "100%", gap: t.spacing.md }}>
        {[1, 2, 3, 4].map((i) => (
          <View key={i} style={{ gap: 6 }}>
            <SkeletonBlock width={140} height={14} />
            <SkeletonBlock width="100%" height={6} style={{ borderRadius: 3 }} />
          </View>
        ))}
      </View>
    </View>
  );
}

// ─── Empty / Not-Assessed State ───────────────────────────────────────────────

function NotAssessedState({ onStart }: { onStart: () => void }) {
  const t = useAppTheme();
  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: t.spacing.xl,
        gap: t.spacing.lg,
      }}
    >
      <View
        style={{
          width: t.ms(80),
          height: t.ms(80),
          borderRadius: t.ms(40),
          backgroundColor: "rgba(137,68,255,0.2)",
          borderWidth: 1,
          borderColor: "rgba(174,134,255,0.4)",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Ionicons name="flash-outline" size={t.ms(36)} color="#C4A5FF" />
      </View>
      <AppText
        style={{
          fontFamily: "Poppins_600SemiBold",
          fontSize: t.fs(20),
          color: "#fff",
          textAlign: "center",
        }}
      >
        Discover Your Readiness
      </AppText>
      <AppText
        style={{
          fontFamily: "Poppins_400Regular",
          fontSize: t.fs(14),
          color: "rgba(255,255,255,0.65)",
          textAlign: "center",
          lineHeight: t.fs(14) * 1.6,
        }}
      >
        A short AI-powered questionnaire that helps us understand how ready you
        are to start a new chapter in your life.
      </AppText>
      <Pressable
        onPress={onStart}
        accessibilityRole="button"
        style={({ pressed }) => ({
          marginTop: t.spacing.sm,
          backgroundColor: "#fff",
          borderRadius: t.radii.pill,
          paddingHorizontal: t.spacing.xl,
          paddingVertical: t.spacing.md,
          flexDirection: "row",
          alignItems: "center",
          gap: t.spacing.sm,
          opacity: pressed ? 0.88 : 1,
        })}
      >
        <Ionicons name="sparkles-outline" size={t.iconSizes.sm} color="#3B1F6E" />
        <AppText
          style={{
            fontFamily: "Poppins_600SemiBold",
            fontSize: t.fs(15),
            color: "#3B1F6E",
          }}
        >
          Start Assessment
        </AppText>
      </Pressable>
    </View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function RestartMeterScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const t = useAppTheme();

  const { data: meter, isLoading, isError, refetch, isRefetching } =
    useRestartMeter();

  const goToChatbot = useCallback(() => {
    router.push("/screen/ai-chatbot");
  }, []);

  const handleRefresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  const styles = useThemedStyles((th) => ({
    container: { flex: 1 },
    header: {
      flexDirection: "row" as const,
      alignItems: "center" as const,
      paddingHorizontal: th.spacing.md,
      paddingTop: insets.top + th.spacing.sm,
      paddingBottom: th.spacing.md,
      gap: th.spacing.sm,
    },
    backBtn: {
      width: th.minTouchTarget,
      height: th.minTouchTarget,
      alignItems: "center" as const,
      justifyContent: "center" as const,
      borderRadius: th.radii.pill,
      backgroundColor: "rgba(255,255,255,0.1)",
    },
    headerTitle: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: th.fs(18),
      color: "#fff",
      flex: 1,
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
      fontSize: th.fs(10),
      letterSpacing: 0.6,
      color: "rgba(255,255,255,0.85)",
    },
    scroll: { flex: 1 },
    content: {
      paddingHorizontal: th.spacing.lg,
      paddingBottom: insets.bottom + th.spacing.xl,
      gap: th.spacing.xl,
    },
    gaugeSection: {
      alignItems: "center" as const,
      gap: th.spacing.md,
    },
    scoreOverlay: {
      position: "absolute" as const,
      alignItems: "center" as const,
      justifyContent: "center" as const,
    },
    scoreNum: {
      fontFamily: "Poppins_700Bold",
      fontSize: th.fs(48),
      color: "#fff",
      lineHeight: Math.round(th.fs(48) * 1.1),
      fontVariant: ["tabular-nums"] as const,
    },
    scoreLabel: {
      fontFamily: "Poppins_400Regular",
      fontSize: th.fs(12),
      color: "rgba(255,255,255,0.55)",
    },
    levelPill: {
      borderRadius: th.radii.pill,
      borderWidth: 1,
      paddingHorizontal: th.spacing.md,
      paddingVertical: th.spacing.xs,
    },
    levelText: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: th.fs(13),
    },
    section: {
      backgroundColor: "rgba(255,255,255,0.06)",
      borderRadius: th.radii.xl,
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.1)",
      padding: th.spacing.lg,
      gap: th.spacing.md,
    },
    sectionTitle: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: th.fs(14),
      color: "rgba(255,255,255,0.9)",
      letterSpacing: 0.3,
    },
    cta: {
      backgroundColor: "#fff",
      borderRadius: th.radii.pill,
      paddingVertical: th.spacing.md,
      flexDirection: "row" as const,
      alignItems: "center" as const,
      justifyContent: "center" as const,
      gap: th.spacing.sm,
    },
    ctaText: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: th.fs(15),
      color: "#3B1F6E",
    },
  }));

  const gaugeSize = Math.min(width * 0.55, 200);
  const assessed = !!meter && !isError;
  const score = clamp(Math.round(meter?.score ?? 0), 0, 100);
  const level: ReadinessLevel = (meter?.level as ReadinessLevel) ?? "low";
  const info = LEVEL_INFO[level] ?? LEVEL_INFO.low;
  const dimensions = meter?.breakdown ?? {};
  const hasDimensions = Object.keys(dimensions).length > 0;

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={["#0F0820", "#1A0E35", "#2D1659"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.3, y: 1 }}
        style={styles.container}
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.backBtn, { opacity: pressed ? 0.7 : 1 }]}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="chevron-back" size={t.iconSizes.md} color="#fff" />
          </Pressable>
          <AppText style={styles.headerTitle}>Restart Meter</AppText>
          <View style={styles.aiPill}>
            <AppText style={styles.aiText}>AI</AppText>
          </View>
        </View>

        {isLoading ? (
          <LoadingSkeleton />
        ) : !assessed ? (
          <NotAssessedState onStart={goToChatbot} />
        ) : (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
                onRefresh={handleRefresh}
                tintColor="rgba(255,255,255,0.5)"
              />
            }
          >
            {/* Score Gauge */}
            <View style={styles.gaugeSection}>
              <View style={{ width: gaugeSize, height: gaugeSize }}>
                <ArcGauge score={score} color={info.color} size={gaugeSize} />
                <View
                  style={[
                    styles.scoreOverlay,
                    { width: gaugeSize, height: gaugeSize },
                  ]}
                >
                  <AppText style={styles.scoreNum} maxFontSizeMultiplier={1.1}>
                    {score}
                  </AppText>
                  <AppText style={styles.scoreLabel}>out of 100</AppText>
                </View>
              </View>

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

              <AppText
                style={{
                  fontFamily: "Poppins_400Regular",
                  fontSize: t.fs(13),
                  color: "rgba(255,255,255,0.65)",
                  textAlign: "center",
                  lineHeight: t.fs(13) * 1.55,
                  paddingHorizontal: t.spacing.md,
                }}
              >
                {info.desc}
              </AppText>
            </View>

            {/* Dimension Breakdown */}
            {hasDimensions && (
              <View style={styles.section}>
                <AppText style={styles.sectionTitle}>Dimension Breakdown</AppText>
                {Object.entries(dimensions).map(([key, val]) => (
                  <DimBar
                    key={key}
                    label={friendlyDimLabel(key)}
                    value={typeof val === "number" ? val : 0}
                    color={info.color}
                  />
                ))}
              </View>
            )}

            {/* Retake CTA */}
            <Pressable
              onPress={goToChatbot}
              accessibilityRole="button"
              accessibilityLabel="Retake assessment"
              style={({ pressed }) => [styles.cta, { opacity: pressed ? 0.88 : 1 }]}
            >
              <Ionicons name="refresh-outline" size={t.iconSizes.sm} color="#3B1F6E" />
              <AppText style={styles.ctaText}>Retake Assessment</AppText>
              <Ionicons name="arrow-forward" size={t.iconSizes.sm} color="#3B1F6E" />
            </Pressable>
          </ScrollView>
        )}
      </LinearGradient>
    </View>
  );
}
