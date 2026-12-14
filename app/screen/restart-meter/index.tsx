import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";

import type { CompatibilityDimension } from "@/api/aiChat";
import {
  useCompatibilityScore,
  useRestartMeter,
} from "@/api/profile/hooks/useProfile";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme, useThemedStyles } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";
import { profileImageSource } from "@/utils/image";

// ─── Helpers ──────────────────────────────────────────────────────────────────

type IconName = keyof typeof Ionicons.glyphMap;

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function formatScore(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

function formatSubScore(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

function formatCalculatedAt(iso?: string): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function getInitials(name?: string): string {
  const letters = (name ?? "")
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0] ?? "")
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return letters || "?";
}

function getTierVisual(score: number): { color: string; desc: string } {
  if (score >= 85) {
    return {
      color: "#4ADE80",
      desc: "Strong alignment across your core values, lifestyle, and emotional goals.",
    };
  }
  if (score >= 65) {
    return {
      color: "#C084FC",
      desc: "Solid common ground with a few areas worth exploring together.",
    };
  }
  if (score >= 45) {
    return {
      color: "#FBBF24",
      desc: "Balanced compatibility with meaningful differences to talk through.",
    };
  }
  return {
    color: "#F87171",
    desc: "Different perspectives across several areas—take your time getting to know each other.",
  };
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

const DIMENSION_META: Record<string, { label: string; icon: IconName }> = {
  emotional_compatibility: {
    label: "Emotional Compatibility",
    icon: "heart-outline",
  },
  life_stage_alignment: {
    label: "Life Stage Alignment",
    icon: "compass-outline",
  },
  communication_compatibility: {
    label: "Communication",
    icon: "chatbubbles-outline",
  },
  value_system_alignment: {
    label: "Value System Alignment",
    icon: "shield-checkmark-outline",
  },
  future_vision_compatibility: {
    label: "Future Vision",
    icon: "sparkles-outline",
  },
  physical_intimacy_compatibility: {
    label: "Physical & Intimacy",
    icon: "flame-outline",
  },
  emotional_readiness: { label: "Emotional", icon: "heart-outline" },
  trust_readiness: { label: "Trust", icon: "shield-checkmark-outline" },
  communication: { label: "Communication", icon: "chatbubbles-outline" },
  self_awareness: { label: "Self-Awareness", icon: "eye-outline" },
  conflict_resolution: {
    label: "Conflict Resolution",
    icon: "git-merge-outline",
  },
  vulnerability: { label: "Vulnerability", icon: "flower-outline" },
  commitment_readiness: { label: "Commitment", icon: "ribbon-outline" },
  social_readiness: { label: "Social", icon: "people-outline" },
};

function friendlyDimMeta(key: string): { label: string; icon: IconName } {
  if (Object.prototype.hasOwnProperty.call(DIMENSION_META, key)) {
    const found = DIMENSION_META[key];
    if (found) return found;
  }
  return {
    label: key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    icon: "analytics-outline",
  };
}

function getScoreColor(score: number): string {
  if (score >= 90) return "#4ADE80";
  if (score >= 75) return "#38BDF8";
  if (score >= 55) return "#FBBF24";
  return "#F87171";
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
      duration: 1100,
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
    <Svg
      width={size}
      height={size}
      style={{ transform: [{ rotate: "135deg" }] }}
    >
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

// ─── Self-Readiness Dimension Bar ─────────────────────────────────────────────

interface DimBarProps {
  label: string;
  value: number;
  color: string;
  icon?: IconName;
}

function DimBar({ label, value, color, icon }: DimBarProps) {
  const t = useAppTheme();
  const widthPct = useSharedValue(0);

  useEffect(() => {
    widthPct.value = withTiming(clamp(value, 0, 100), {
      duration: 800,
      easing: Easing.out(Easing.cubic),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const animStyle = useAnimatedProps(() => ({
    width: `${widthPct.value}%` as `${number}%`,
  }));

  return (
    <View style={{ gap: 6 }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            flex: 1,
          }}
        >
          {icon ? (
            <View
              style={{
                width: t.ms(22),
                height: t.ms(22),
                borderRadius: t.ms(7),
                backgroundColor: `${color}1A`,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name={icon} size={t.ms(13)} color={color} />
            </View>
          ) : null}
          <AppText
            style={{
              fontFamily: "Poppins_400Regular",
              fontSize: t.fs(12.5),
              color: "rgba(255,255,255,0.78)",
              flex: 1,
            }}
            numberOfLines={1}
          >
            {label}
          </AppText>
        </View>
        <AppText
          style={{
            fontFamily: "Poppins_600SemiBold",
            fontSize: t.fs(12),
            color,
            fontVariant: ["tabular-nums"],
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
          style={[
            { height: "100%", borderRadius: 3, backgroundColor: color },
            animStyle,
          ]}
        />
      </View>
    </View>
  );
}

// ─── Match Compatibility Dimension Card ───────────────────────────────────────

function CompatibilityDimensionCard({
  dimKey,
  dimension,
  partnerName,
  index,
}: {
  dimKey: string;
  dimension: CompatibilityDimension;
  partnerName: string;
  index: number;
}) {
  const t = useAppTheme();
  const meta = friendlyDimMeta(dimKey);
  const score = clamp(dimension.compatibilityScore ?? 0, 0, 100);
  const barColor = getScoreColor(score);
  const widthPct = useSharedValue(0);

  useEffect(() => {
    widthPct.value = withTiming(score, {
      duration: 850,
      easing: Easing.out(Easing.cubic),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [score]);

  const animBarStyle = useAnimatedProps(() => ({
    width: `${widthPct.value}%` as `${number}%`,
  }));

  const growthAreas = dimension.growthAreas ?? [];
  const considerations = dimension.considerations ?? [];

  return (
    <Animated.View
      entering={FadeInDown.delay(Math.min(index, 6) * 60).duration(320)}
      style={{
        backgroundColor: "rgba(255,255,255,0.06)",
        borderRadius: t.radii.lg,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.1)",
        padding: t.spacing.md,
        gap: t.spacing.sm,
      }}
    >
      {/* Top Row: Icon + Title + Weight + Score */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: t.spacing.sm,
        }}
      >
        <View
          style={{
            width: t.ms(34),
            height: t.ms(34),
            borderRadius: t.ms(11),
            backgroundColor: `${barColor}20`,
            borderWidth: 1,
            borderColor: `${barColor}40`,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons name={meta.icon} size={t.ms(17)} color={barColor} />
        </View>

        <View style={{ flex: 1, gap: 1 }}>
          <AppText
            style={{
              fontFamily: "Poppins_600SemiBold",
              fontSize: t.fs(13.5),
              color: "#FFFFFF",
            }}
            numberOfLines={1}
          >
            {meta.label}
          </AppText>
          <AppText
            style={{
              fontFamily: "Poppins_400Regular",
              fontSize: t.fs(11),
              color: "rgba(255,255,255,0.55)",
            }}
          >
            Weight {dimension.weight}%
          </AppText>
        </View>

        <View
          style={{
            paddingHorizontal: t.spacing.sm + 2,
            paddingVertical: 4,
            borderRadius: t.radii.pill,
            backgroundColor: `${barColor}20`,
          }}
        >
          <AppText
            style={{
              fontFamily: "Poppins_700Bold",
              fontSize: t.fs(13),
              color: barColor,
              fontVariant: ["tabular-nums"],
            }}
          >
            {formatScore(score)}%
          </AppText>
        </View>
      </View>

      {/* Progress Bar */}
      <View
        style={{
          height: 7,
          borderRadius: 4,
          backgroundColor: "rgba(255,255,255,0.1)",
          overflow: "hidden",
        }}
      >
        <Animated.View
          style={[
            { height: "100%", borderRadius: 4, backgroundColor: barColor },
            animBarStyle,
          ]}
        />
      </View>

      {/* You vs Partner Sub-scores */}
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <AppText
          style={{
            fontFamily: "Poppins_400Regular",
            fontSize: t.fs(11),
            color: "rgba(255,255,255,0.62)",
          }}
        >
          You: {formatSubScore(dimension.userAScore)} / {dimension.weight}
        </AppText>
        <AppText
          style={{
            fontFamily: "Poppins_400Regular",
            fontSize: t.fs(11),
            color: "rgba(255,255,255,0.62)",
          }}
        >
          {partnerName.split(" ")[0] || "Match"}:{" "}
          {formatSubScore(dimension.userBScore)} / {dimension.weight}
        </AppText>
      </View>

      {/* Growth Areas & Considerations */}
      {growthAreas.length > 0 ? (
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 6,
            paddingTop: 2,
          }}
        >
          {growthAreas.map((area) => (
            <View
              key={area}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 5,
                backgroundColor: "rgba(251,191,36,0.14)",
                borderWidth: 1,
                borderColor: "rgba(251,191,36,0.35)",
                borderRadius: t.radii.pill,
                paddingHorizontal: t.spacing.sm + 2,
                paddingVertical: 4,
              }}
            >
              <Ionicons
                name="trending-up-outline"
                size={t.ms(12)}
                color="#FBBF24"
              />
              <AppText
                style={{
                  fontFamily: "Poppins_500Medium",
                  fontSize: t.fs(11),
                  color: "#FDE68A",
                  textTransform: "capitalize",
                }}
              >
                Growth area: {area}
              </AppText>
            </View>
          ))}
        </View>
      ) : null}

      {considerations.length > 0 ? (
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 6,
          }}
        >
          {considerations.map((note) => (
            <View
              key={note}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 5,
                backgroundColor: "rgba(192,132,252,0.14)",
                borderWidth: 1,
                borderColor: "rgba(192,132,252,0.35)",
                borderRadius: t.radii.pill,
                paddingHorizontal: t.spacing.sm + 2,
                paddingVertical: 4,
              }}
            >
              <Ionicons
                name="information-circle-outline"
                size={t.ms(12)}
                color="#C084FC"
              />
              <AppText
                style={{
                  fontFamily: "Poppins_500Medium",
                  fontSize: t.fs(11),
                  color: "#E9D5FF",
                }}
              >
                {note}
              </AppText>
            </View>
          ))}
        </View>
      ) : null}
    </Animated.View>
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
        {
          width,
          height,
          borderRadius: 8,
          backgroundColor: "rgba(255,255,255,0.08)",
        },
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
      <SkeletonBlock width={140} height={28} />
      <SkeletonBlock width="100%" height={92} style={{ borderRadius: 16 }} />
      <View style={{ width: "100%", gap: t.spacing.md }}>
        {[1, 2, 3, 4].map((i) => (
          <SkeletonBlock
            key={i}
            width="100%"
            height={92}
            style={{ borderRadius: 16 }}
          />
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
        <Ionicons
          name="sparkles-outline"
          size={t.iconSizes.sm}
          color="#3B1F6E"
        />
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

// ─── Compatibility Error State ────────────────────────────────────────────────

function CompatibilityErrorState({
  onRetry,
  onContinueSwiping,
}: {
  onRetry: () => void;
  onContinueSwiping: () => void;
}) {
  const t = useAppTheme();
  return (
    <View
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: t.spacing.xl,
        gap: t.spacing.md,
      }}
    >
      <View
        style={{
          width: t.ms(72),
          height: t.ms(72),
          borderRadius: t.ms(36),
          backgroundColor: "rgba(248,113,113,0.16)",
          borderWidth: 1,
          borderColor: "rgba(248,113,113,0.35)",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Ionicons
          name="cloud-offline-outline"
          size={t.ms(32)}
          color="#F87171"
        />
      </View>

      <AppText
        style={{
          fontFamily: "Poppins_600SemiBold",
          fontSize: t.fs(18),
          color: "#fff",
          textAlign: "center",
        }}
      >
        Couldn&apos;t calculate compatibility
      </AppText>
      <AppText
        style={{
          fontFamily: "Poppins_400Regular",
          fontSize: t.fs(13.5),
          color: "rgba(255,255,255,0.65)",
          textAlign: "center",
          lineHeight: t.fs(13.5) * 1.55,
        }}
      >
        Your like was saved. You can retry loading the score or go back and
        continue swiping.
      </AppText>

      <View
        style={{
          flexDirection: "row",
          gap: t.spacing.sm,
          marginTop: t.spacing.sm,
        }}
      >
        <Pressable
          onPress={onContinueSwiping}
          accessibilityRole="button"
          style={({ pressed }) => ({
            backgroundColor: "rgba(255,255,255,0.12)",
            borderRadius: t.radii.pill,
            paddingHorizontal: t.spacing.lg,
            paddingVertical: t.spacing.sm + 4,
            opacity: pressed ? 0.8 : 1,
          })}
        >
          <AppText
            style={{
              fontFamily: "Poppins_600SemiBold",
              fontSize: t.fs(14),
              color: "#fff",
            }}
          >
            Continue Swiping
          </AppText>
        </Pressable>

        <Pressable
          onPress={onRetry}
          accessibilityRole="button"
          style={({ pressed }) => ({
            backgroundColor: "#fff",
            borderRadius: t.radii.pill,
            paddingHorizontal: t.spacing.lg,
            paddingVertical: t.spacing.sm + 4,
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <AppText
            style={{
              fontFamily: "Poppins_600SemiBold",
              fontSize: t.fs(14),
              color: "#3B1F6E",
            }}
          >
            Try Again
          </AppText>
        </Pressable>
      </View>
    </View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function RestartMeterScreen() {
  const params = useLocalSearchParams<{
    userId?: string | string[];
    userName?: string | string[];
    userPhoto?: string | string[];
  }>();
  const targetUserId = Array.isArray(params.userId)
    ? (params.userId[0] ?? "")
    : (params.userId ?? "");
  const targetUserName = Array.isArray(params.userName)
    ? (params.userName[0] ?? "")
    : (params.userName ?? "");
  const targetUserPhoto = Array.isArray(params.userPhoto)
    ? (params.userPhoto[0] ?? "")
    : (params.userPhoto ?? "");

  const isCompatibilityMode = Boolean(targetUserId);

  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const t = useAppTheme();

  const selfMeterQuery = useRestartMeter();
  const compatibilityQuery = useCompatibilityScore(
    isCompatibilityMode ? targetUserId : undefined,
  );

  const goBack = useCallback(() => {
    selectionHaptic();
    if (router.canGoBack()) router.back();
    else router.replace("/matches");
  }, []);

  const goToChatbot = useCallback(() => {
    router.push("/screen/ai-chatbot");
  }, []);

  const handleRefresh = useCallback(() => {
    if (isCompatibilityMode) void compatibilityQuery.refetch();
    else void selfMeterQuery.refetch();
  }, [isCompatibilityMode, compatibilityQuery, selfMeterQuery]);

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
      paddingBottom: th.spacing.xxl,
      gap: th.spacing.lg,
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
      fontSize: th.fs(42),
      color: "#fff",
      lineHeight: Math.round(th.fs(42) * 1.15),
      fontVariant: ["tabular-nums"] as const,
    },
    scoreLabel: {
      fontFamily: "Poppins_400Regular",
      fontSize: th.fs(12),
      color: "rgba(255,255,255,0.6)",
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

  const gaugeSize = Math.min(width * 0.54, 200);

  // ── Compatibility Mode Render ───────────────────────────────────────────────
  if (isCompatibilityMode) {
    const compat = compatibilityQuery.data;
    const overallScore = clamp(compat?.overallScore ?? 0, 0, 100);
    const tierVisual = getTierVisual(overallScore);
    const tierLabel = compat?.compatibilityTier || "Compatibility Score";
    const breakdownEntries = Object.entries(compat?.dimensionalBreakdown ?? {});
    const calculatedTime = formatCalculatedAt(compat?.calculatedAt);
    const displayName = targetUserName || "this member";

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
              onPress={goBack}
              style={({ pressed }) => [
                styles.backBtn,
                { opacity: pressed ? 0.7 : 1 },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Back to continue swiping"
            >
              <Ionicons
                name="chevron-back"
                size={t.iconSizes.md}
                color="#fff"
              />
            </Pressable>
            <AppText style={styles.headerTitle}>Restart Meter</AppText>
            <View style={styles.aiPill}>
              <AppText style={styles.aiText}>AI MATCH</AppText>
            </View>
          </View>

          {compatibilityQuery.isPending ? (
            <LoadingSkeleton />
          ) : compatibilityQuery.isError || !compat ? (
            <CompatibilityErrorState
              onRetry={() => void compatibilityQuery.refetch()}
              onContinueSwiping={goBack}
            />
          ) : (
            <>
              <ScrollView
                style={styles.scroll}
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
                refreshControl={
                  <RefreshControl
                    refreshing={compatibilityQuery.isRefetching}
                    onRefresh={handleRefresh}
                    tintColor="rgba(255,255,255,0.5)"
                  />
                }
              >
                {/* Liked User Banner */}
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: t.spacing.md,
                    backgroundColor: "rgba(255,255,255,0.07)",
                    borderRadius: t.radii.xl,
                    borderWidth: 1,
                    borderColor: "rgba(255,255,255,0.12)",
                    padding: t.spacing.md,
                  }}
                >
                  <View
                    style={{
                      width: t.ms(48),
                      height: t.ms(48),
                      borderRadius: t.ms(24),
                      overflow: "hidden",
                      backgroundColor: "rgba(137,68,255,0.3)",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {targetUserPhoto ? (
                      <Image
                        source={profileImageSource(targetUserPhoto)}
                        style={StyleSheet.absoluteFill}
                        contentFit="cover"
                      />
                    ) : (
                      <AppText
                        style={{
                          fontFamily: "Poppins_700Bold",
                          fontSize: t.fs(16),
                          color: "#fff",
                        }}
                      >
                        {getInitials(displayName)}
                      </AppText>
                    )}
                  </View>

                  <View style={{ flex: 1 }}>
                    <AppText
                      style={{
                        fontFamily: "Poppins_600SemiBold",
                        fontSize: t.fs(14),
                        color: "#fff",
                      }}
                      numberOfLines={1}
                    >
                      You & {displayName}
                    </AppText>
                    <AppText
                      style={{
                        fontFamily: "Poppins_400Regular",
                        fontSize: t.fs(11.5),
                        color: "rgba(255,255,255,0.62)",
                      }}
                    >
                      {calculatedTime
                        ? `Calculated ${calculatedTime}`
                        : "AI Compatibility Breakdown"}
                    </AppText>
                  </View>

                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: "/screen/profile/[id]",
                        params: { id: targetUserId },
                      })
                    }
                    accessibilityRole="button"
                    accessibilityLabel={`View ${displayName}'s profile`}
                    style={({ pressed }) => ({
                      paddingHorizontal: t.spacing.sm + 2,
                      paddingVertical: t.spacing.xs + 2,
                      borderRadius: t.radii.pill,
                      backgroundColor: "rgba(255,255,255,0.12)",
                      opacity: pressed ? 0.75 : 1,
                    })}
                  >
                    <AppText
                      style={{
                        fontFamily: "Poppins_500Medium",
                        fontSize: t.fs(11.5),
                        color: "#fff",
                      }}
                    >
                      Profile
                    </AppText>
                  </Pressable>
                </View>

                {/* Hero Compatibility Gauge */}
                <View style={styles.gaugeSection}>
                  <View style={{ width: gaugeSize, height: gaugeSize }}>
                    <ArcGauge
                      score={overallScore}
                      color={tierVisual.color}
                      size={gaugeSize}
                    />
                    <View
                      style={[
                        styles.scoreOverlay,
                        { width: gaugeSize, height: gaugeSize },
                      ]}
                    >
                      <AppText
                        style={styles.scoreNum}
                        maxFontSizeMultiplier={1.1}
                      >
                        {formatScore(overallScore)}%
                      </AppText>
                      <AppText style={styles.scoreLabel}>compatibility</AppText>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.levelPill,
                      {
                        backgroundColor: tierVisual.color + "22",
                        borderColor: tierVisual.color + "66",
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 6,
                      },
                    ]}
                  >
                    <Ionicons
                      name="sparkles"
                      size={t.ms(14)}
                      color={tierVisual.color}
                    />
                    <AppText
                      style={[styles.levelText, { color: tierVisual.color }]}
                    >
                      {tierLabel}
                    </AppText>
                  </View>

                  <AppText
                    style={{
                      fontFamily: "Poppins_400Regular",
                      fontSize: t.fs(13),
                      color: "rgba(255,255,255,0.68)",
                      textAlign: "center",
                      lineHeight: t.fs(13) * 1.55,
                      paddingHorizontal: t.spacing.md,
                    }}
                  >
                    {tierVisual.desc}
                  </AppText>
                </View>

                {/* Dimensional Breakdown Cards */}
                {breakdownEntries.length > 0 ? (
                  <View style={{ gap: t.spacing.sm + 2 }}>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                      }}
                    >
                      <AppText style={styles.sectionTitle}>
                        Compatibility Breakdown
                      </AppText>
                      <AppText
                        style={{
                          fontFamily: "Poppins_400Regular",
                          fontSize: t.fs(11.5),
                          color: "rgba(255,255,255,0.55)",
                        }}
                      >
                        {breakdownEntries.length} dimensions
                      </AppText>
                    </View>

                    {breakdownEntries.map(([key, dim], index) => (
                      <CompatibilityDimensionCard
                        key={key}
                        dimKey={key}
                        dimension={dim}
                        partnerName={displayName}
                        index={index}
                      />
                    ))}
                  </View>
                ) : null}
              </ScrollView>

              {/* Sticky Bottom CTA: Continue Swiping */}
              <View
                style={{
                  paddingHorizontal: t.spacing.lg,
                  paddingTop: t.spacing.sm + 2,
                  paddingBottom: Math.max(insets.bottom, t.spacing.md),
                  borderTopWidth: 1,
                  borderTopColor: "rgba(255,255,255,0.1)",
                  backgroundColor: "rgba(15,8,32,0.92)",
                }}
              >
                <Pressable
                  onPress={goBack}
                  accessibilityRole="button"
                  accessibilityLabel="Continue swiping"
                  style={({ pressed }) => [
                    styles.cta,
                    { opacity: pressed ? 0.88 : 1 },
                  ]}
                  // style={{}}
                  className="flex flex-row  gap-2 items-center"
                >
                  <Ionicons
                    name="arrow-back"
                    size={t.iconSizes.sm}
                    color="#3B1F6E"
                  />
                  <AppText style={styles.ctaText}>Continue Swiping</AppText>
                </Pressable>
              </View>
            </>
          )}
        </LinearGradient>
      </View>
    );
  }

  // ── Self Readiness Mode Render ──────────────────────────────────────────────
  const meter = selfMeterQuery.data;
  const assessed = !!meter && !selfMeterQuery.isError;
  const score = clamp(Math.round(meter?.score ?? 0), 0, 100);
  const level: ReadinessLevel = (meter?.level as ReadinessLevel) ?? "low";
  const info = LEVEL_INFO[level] ?? LEVEL_INFO.low;
  const dimensions = meter?.breakdown ?? {};
  const hasDimensions = Object.keys(dimensions).length > 0;

  // Compute sorted dimensions for the insights section
  const dimEntries = Object.entries(dimensions)
    .map(([key, val]) => ({
      key,
      value: typeof val === "number" ? val : 0,
      meta: friendlyDimMeta(key),
    }))
    .sort((a, b) => b.value - a.value);
  const topStrengths = dimEntries.slice(0, 2);
  const growthAreas = dimEntries.slice(-2).reverse();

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
            onPress={goBack}
            style={({ pressed }) => [
              styles.backBtn,
              { opacity: pressed ? 0.7 : 1 },
            ]}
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

        {selfMeterQuery.isLoading ? (
          <LoadingSkeleton />
        ) : !assessed ? (
          <NotAssessedState onStart={goToChatbot} />
        ) : (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[
              styles.content,
              { paddingBottom: insets.bottom + t.spacing.xl },
            ]}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={selfMeterQuery.isRefetching}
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

            {/* AI Summary Card */}
            {meter?.summary ? (
              <Animated.View
                entering={FadeInDown.delay(60).duration(360)}
                style={[
                  styles.section,
                  {
                    borderColor: "rgba(192,132,252,0.22)",
                    backgroundColor: "rgba(137,68,255,0.1)",
                  },
                ]}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: t.spacing.sm,
                  }}
                >
                  <View
                    style={{
                      width: t.ms(28),
                      height: t.ms(28),
                      borderRadius: t.ms(9),
                      backgroundColor: "rgba(192,132,252,0.2)",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Ionicons name="sparkles" size={t.ms(15)} color="#C084FC" />
                  </View>
                  <AppText style={[styles.sectionTitle, { color: "#E9D5FF" }]}>
                    AI Insight
                  </AppText>
                </View>
                <AppText
                  style={{
                    fontFamily: "Poppins_400Regular",
                    fontSize: t.fs(13.5),
                    color: "rgba(255,255,255,0.82)",
                    lineHeight: t.fs(13.5) * 1.65,
                  }}
                >
                  {meter.summary}
                </AppText>
              </Animated.View>
            ) : null}

            {/* Strengths & Growth Insights */}
            {dimEntries.length >= 4 ? (
              <Animated.View
                entering={FadeInDown.delay(100).duration(360)}
                style={styles.section}
              >
                <AppText style={styles.sectionTitle}>Your Snapshot</AppText>
                <View style={{ flexDirection: "row", gap: t.spacing.md }}>
                  {/* Strengths */}
                  <View style={{ flex: 1, gap: t.spacing.sm }}>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 5,
                      }}
                    >
                      <Ionicons
                        name="checkmark-circle"
                        size={t.ms(14)}
                        color="#4ADE80"
                      />
                      <AppText
                        style={{
                          fontFamily: "Poppins_600SemiBold",
                          fontSize: t.fs(11.5),
                          color: "#4ADE80",
                        }}
                      >
                        Strengths
                      </AppText>
                    </View>
                    {topStrengths.map((dim) => (
                      <View
                        key={dim.key}
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 6,
                          backgroundColor: "rgba(74,222,128,0.1)",
                          borderRadius: t.radii.md,
                          paddingHorizontal: t.spacing.sm,
                          paddingVertical: 5,
                        }}
                      >
                        <Ionicons
                          name={dim.meta.icon}
                          size={t.ms(12)}
                          color="#4ADE80"
                        />
                        <AppText
                          style={{
                            fontFamily: "Poppins_400Regular",
                            fontSize: t.fs(11.5),
                            color: "rgba(255,255,255,0.85)",
                            flex: 1,
                          }}
                          numberOfLines={1}
                        >
                          {dim.meta.label}
                        </AppText>
                      </View>
                    ))}
                  </View>

                  {/* Growth Areas */}
                  <View style={{ flex: 1, gap: t.spacing.sm }}>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 5,
                      }}
                    >
                      <Ionicons
                        name="trending-up-outline"
                        size={t.ms(14)}
                        color="#FBBF24"
                      />
                      <AppText
                        style={{
                          fontFamily: "Poppins_600SemiBold",
                          fontSize: t.fs(11.5),
                          color: "#FBBF24",
                        }}
                      >
                        To Nurture
                      </AppText>
                    </View>
                    {growthAreas.map((dim) => (
                      <View
                        key={dim.key}
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 6,
                          backgroundColor: "rgba(251,191,36,0.1)",
                          borderRadius: t.radii.md,
                          paddingHorizontal: t.spacing.sm,
                          paddingVertical: 5,
                        }}
                      >
                        <Ionicons
                          name={dim.meta.icon}
                          size={t.ms(12)}
                          color="#FBBF24"
                        />
                        <AppText
                          style={{
                            fontFamily: "Poppins_400Regular",
                            fontSize: t.fs(11.5),
                            color: "rgba(255,255,255,0.85)",
                            flex: 1,
                          }}
                          numberOfLines={1}
                        >
                          {dim.meta.label}
                        </AppText>
                      </View>
                    ))}
                  </View>
                </View>
              </Animated.View>
            ) : null}

            {/* Dimension Breakdown */}
            {hasDimensions && (
              <Animated.View
                entering={FadeInDown.delay(140).duration(360)}
                style={styles.section}
              >
                <AppText style={styles.sectionTitle}>
                  Dimension Breakdown
                </AppText>
                {dimEntries.map((dim) => (
                  <DimBar
                    key={dim.key}
                    label={dim.meta.label}
                    value={dim.value}
                    color={getScoreColor(dim.value)}
                    icon={dim.meta.icon}
                  />
                ))}
              </Animated.View>
            )}

            {/* Retake CTA */}
            <Pressable
              onPress={goToChatbot}
              accessibilityRole="button"
              accessibilityLabel="Retake assessment"
              style={({ pressed }) => [
                styles.cta,
                { opacity: pressed ? 0.88 : 1 },
              ]}
            >
              <Ionicons
                name="refresh-outline"
                size={t.iconSizes.sm}
                color="#3B1F6E"
              />
              <AppText style={styles.ctaText}>Retake Assessment</AppText>
              <Ionicons
                name="arrow-forward"
                size={t.iconSizes.sm}
                color="#3B1F6E"
              />
            </Pressable>
          </ScrollView>
        )}
      </LinearGradient>
    </View>
  );
}
