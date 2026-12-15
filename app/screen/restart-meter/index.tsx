import Ionicons from "@expo/vector-icons/Ionicons";
import { useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { PressableOpacity } from "@/components/ui/PressableOpacity";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  FadeIn,
  FadeInDown,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  RadialGradient,
  Stop,
} from "react-native-svg";

import type { CompatibilityDimension } from "@/api/aiChat";
import {
  getErrorMessage,
  hasHttpStatus,
  isNetworkError,
} from "@/api/client/errorHandler";
import {
  useAssessmentProgress,
  useCompatibilityScore,
  useRestartMeter,
} from "@/api/profile/hooks/useProfile";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme, useThemedStyles } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";
import { profileImageSource } from "@/utils/image";

// ─── Design tokens ────────────────────────────────────────────────────────────

type MeterPalette = {
  bgTop: string;
  bgMid: string;
  bgBottom: string;
  orbA: string;
  orbB: string;
  orbC: string;
  orbOpacityA: number;
  orbOpacityB: number;
  orbOpacityC: number;

  glass: string;
  glassStrong: string;
  glassEdge: string;
  glassSheen: string;
  glassSheenSoft: string;
  border: string;
  track: string;

  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  bodyText: string;

  accent: string;
  accentSoft: string;
  accentDeep: string;
  good: string;
  info: string;
  warn: string;
  bad: string;

  insetBg: string;
  insetBorder: string;
  iconChipBg: string;
  iconChipFg: string;
  growthBg: string;
  growthBorder: string;
  considerBg: string;
  considerBorder: string;
  strongWarnText: string;

  skeleton: string;
  footerBg: string;
  gaugeTick: string;
  gaugeDot: string;
  scoreShadow: string;
  ctaBg: string;
  ctaFg: string;
};

/** Immersive dark meter (the original look). */
const DARK_METER: MeterPalette = {
  bgTop: "#0A0518",
  bgMid: "#150A2E",
  bgBottom: "#2A1150",
  orbA: "#7C3AED",
  orbB: "#EC4899",
  orbC: "#38BDF8",
  orbOpacityA: 0.28,
  orbOpacityB: 0.18,
  orbOpacityC: 0.1,

  glass: "rgba(255,255,255,0.055)",
  glassStrong: "rgba(255,255,255,0.09)",
  glassEdge: "rgba(255,255,255,0.14)",
  glassSheen: "rgba(255,255,255,0.16)",
  glassSheenSoft: "rgba(255,255,255,0.02)",
  border: "rgba(255,255,255,0.1)",
  track: "rgba(255,255,255,0.08)",

  textPrimary: "#FFFFFF",
  textSecondary: "rgba(255,255,255,0.74)",
  textMuted: "rgba(255,255,255,0.48)",
  bodyText: "rgba(255,255,255,0.86)",

  accent: "#C084FC",
  accentSoft: "#E9D5FF",
  accentDeep: "#2E1065",
  good: "#4ADE80",
  info: "#38BDF8",
  warn: "#FBBF24",
  bad: "#F87171",

  insetBg: "rgba(0,0,0,0.14)",
  insetBorder: "rgba(255,255,255,0.08)",
  iconChipBg: "rgba(255,255,255,0.08)",
  iconChipFg: "rgba(255,255,255,0.75)",
  growthBg: "rgba(251,191,36,0.08)",
  growthBorder: "rgba(251,191,36,0.16)",
  considerBg: "rgba(192,132,252,0.08)",
  considerBorder: "rgba(192,132,252,0.16)",
  strongWarnText: "#FDE68A",

  skeleton: "rgba(255,255,255,0.08)",
  footerBg: "rgba(10,5,24,0.92)",
  gaugeTick: "rgba(255,255,255,0.22)",
  gaugeDot: "#FFFFFF",
  scoreShadow: "rgba(0,0,0,0.35)",
  ctaBg: "#FFFFFF",
  ctaFg: "#2E1065",
};

/** Soft lavender meter for light mode. */
const LIGHT_METER: MeterPalette = {
  bgTop: "#FBF9FF",
  bgMid: "#F4EEFF",
  bgBottom: "#EADFFF",
  orbA: "#A78BFA",
  orbB: "#F9A8D4",
  orbC: "#7DD3FC",
  orbOpacityA: 0.2,
  orbOpacityB: 0.14,
  orbOpacityC: 0.12,

  glass: "rgba(255,255,255,0.72)",
  glassStrong: "rgba(255,255,255,0.9)",
  glassEdge: "rgba(109,40,217,0.14)",
  glassSheen: "rgba(255,255,255,0.65)",
  glassSheenSoft: "rgba(137,68,255,0.02)",
  border: "rgba(46,16,101,0.1)",
  track: "rgba(46,16,101,0.1)",

  textPrimary: "#1A1020",
  textSecondary: "rgba(26,16,32,0.72)",
  textMuted: "rgba(26,16,32,0.5)",
  bodyText: "rgba(26,16,32,0.82)",

  accent: "#7C3AED",
  accentSoft: "#6D28D9",
  accentDeep: "#2E1065",
  good: "#059669",
  info: "#0284C7",
  warn: "#B45309",
  bad: "#DC2626",

  insetBg: "rgba(124,58,237,0.05)",
  insetBorder: "rgba(46,16,101,0.08)",
  iconChipBg: "rgba(46,16,101,0.06)",
  iconChipFg: "rgba(26,16,32,0.62)",
  growthBg: "rgba(180,83,9,0.08)",
  growthBorder: "rgba(180,83,9,0.2)",
  considerBg: "rgba(124,58,237,0.08)",
  considerBorder: "rgba(124,58,237,0.2)",
  strongWarnText: "#92400E",

  skeleton: "rgba(46,16,101,0.08)",
  footerBg: "rgba(251,249,255,0.96)",
  gaugeTick: "rgba(46,16,101,0.18)",
  gaugeDot: "#FFFFFF",
  scoreShadow: "transparent",
  ctaBg: "#7C3AED",
  ctaFg: "#FFFFFF",
};

function useMeterColors(): MeterPalette {
  const { isDark } = useAppTheme();
  return isDark ? DARK_METER : LIGHT_METER;
}

const FONT = {
  regular: "Poppins_400Regular",
  medium: "Poppins_500Medium",
  semi: "Poppins_600SemiBold",
  bold: "Poppins_700Bold",
} as const;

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

/**
 * The self meter endpoint returns 404 (or an assessment-related 4xx) while the
 * signed-in user hasn't completed the questionnaire. Network/server failures
 * are not treated as a missing assessment.
 */
function isAssessmentMissingError(error: unknown): boolean {
  if (!error || isNetworkError(error)) return false;
  if (hasHttpStatus(error, 404)) return true;

  const message = getErrorMessage(error).toLowerCase();
  const mentionsAssessment =
    message.includes("assessment") ||
    message.includes("questionnaire") ||
    message.includes("restart meter") ||
    message.includes("restart-meter");

  return (
    mentionsAssessment &&
    (hasHttpStatus(error, 400) ||
      hasHttpStatus(error, 409) ||
      hasHttpStatus(error, 422))
  );
}

function getTierVisual(
  score: number,
  C: MeterPalette,
): { color: string; desc: string } {
  if (score >= 85) {
    return {
      color: C.good,
      desc: "Strong alignment across your core values, lifestyle, and emotional goals.",
    };
  }
  if (score >= 65) {
    return {
      color: C.accent,
      desc: "Solid common ground with a few areas worth exploring together.",
    };
  }
  if (score >= 45) {
    return {
      color: C.warn,
      desc: "Balanced compatibility with meaningful differences to talk through.",
    };
  }
  return {
    color: C.bad,
    desc: "Different perspectives across several areas. Take your time getting to know each other.",
  };
}

const LEVEL_META = {
  high: {
    label: "High readiness",
    desc: "You seem ready to open your heart again. Take it at your own pace.",
  },
  medium: {
    label: "Medium readiness",
    desc: "You are getting there. Retake the assessment anytime to track your growth.",
  },
  low: {
    label: "Low readiness",
    desc: "Take your time. Healing is not a race, and you can retake this whenever you like.",
  },
} as const;

type ReadinessLevel = keyof typeof LEVEL_META;

function getLevelInfo(level: string, C: MeterPalette) {
  const key: ReadinessLevel =
    level === "high" || level === "medium" ? level : "low";
  const color = key === "high" ? C.good : key === "medium" ? C.warn : C.bad;
  return { ...LEVEL_META[key], color };
}

const DIMENSION_META: Record<string, { label: string; icon: IconName }> = {
  emotional_compatibility: {
    label: "Emotional compatibility",
    icon: "heart-outline",
  },
  life_stage_alignment: {
    label: "Life stage alignment",
    icon: "compass-outline",
  },
  communication_compatibility: {
    label: "Communication",
    icon: "chatbubbles-outline",
  },
  value_system_alignment: {
    label: "Value system alignment",
    icon: "shield-checkmark-outline",
  },
  future_vision_compatibility: {
    label: "Future vision",
    icon: "sparkles-outline",
  },
  physical_intimacy_compatibility: {
    label: "Physical & intimacy",
    icon: "flame-outline",
  },
  emotional_readiness: { label: "Emotional", icon: "heart-outline" },
  trust_readiness: { label: "Trust", icon: "shield-checkmark-outline" },
  communication: { label: "Communication", icon: "chatbubbles-outline" },
  self_awareness: { label: "Self-awareness", icon: "eye-outline" },
  conflict_resolution: {
    label: "Conflict resolution",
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
  const spaced = key.replace(/_/g, " ");
  return {
    label: spaced.charAt(0).toUpperCase() + spaced.slice(1),
    icon: "analytics-outline",
  };
}

function getScoreColor(score: number, C: MeterPalette): string {
  if (score >= 90) return C.good;
  if (score >= 75) return C.info;
  if (score >= 55) return C.warn;
  return C.bad;
}

// ─── Ambient background orbs ──────────────────────────────────────────────────

function AmbientBackdrop() {
  const C = useMeterColors();
  const driftA = useSharedValue(0);
  const driftB = useSharedValue(0);

  useEffect(() => {
    driftA.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 9000, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 9000, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
    driftB.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 11000, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 11000, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
  }, [driftA, driftB]);

  const orbAStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: driftA.value * 40 - 20 },
      { translateY: driftA.value * -30 + 15 },
    ],
  }));

  const orbBStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: driftB.value * -50 + 25 },
      { translateY: driftB.value * 35 - 18 },
    ],
  }));

  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { overflow: "hidden" }]}
    >
      <Animated.View
        style={[
          {
            position: "absolute",
            top: -120,
            left: -100,
            width: 380,
            height: 380,
            borderRadius: 190,
            backgroundColor: C.orbA,
            opacity: C.orbOpacityA,
          },
          orbAStyle,
        ]}
      />
      <Animated.View
        style={[
          {
            position: "absolute",
            bottom: -140,
            right: -120,
            width: 360,
            height: 360,
            borderRadius: 180,
            backgroundColor: C.orbB,
            opacity: C.orbOpacityB,
          },
          orbBStyle,
        ]}
      />
      <Animated.View
        style={[
          {
            position: "absolute",
            top: 260,
            right: -140,
            width: 300,
            height: 300,
            borderRadius: 150,
            backgroundColor: C.orbC,
            opacity: C.orbOpacityC,
          },
          orbAStyle,
        ]}
      />
    </View>
  );
}

// ─── Glass card ───────────────────────────────────────────────────────────────

function GlassCard({
  children,
  style,
  radius = 24,
  highlight = true,
  padding = 16,
}: {
  children: React.ReactNode;
  style?: object;
  radius?: number;
  highlight?: boolean;
  padding?: number;
}) {
  const C = useMeterColors();
  return (
    <View
      style={[
        {
          backgroundColor: C.glass,
          borderRadius: radius,
          borderWidth: 1,
          borderColor: C.glassEdge,
          padding,
          overflow: "hidden",
        },
        style,
      ]}
    >
      {highlight ? (
        <LinearGradient
          colors={[C.glassSheen, C.glassSheenSoft, "transparent"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.4, y: 0.7 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
      ) : null}
      {children}
    </View>
  );
}

// ─── Animated arc gauge with ticks + halo ────────────────────────────────────

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const GAUGE_STROKE = 14;

function ArcGauge({
  score,
  color,
  size,
}: {
  score: number;
  color: string;
  size: number;
}) {
  const C = useMeterColors();
  const radius = (size - GAUGE_STROKE - 10) / 2;
  const circumference = 2 * Math.PI * radius;
  const arcLength = circumference * 0.75; // 270° arc
  const progress = useSharedValue(0);
  const halo = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(clamp(score, 0, 100) / 100, {
      duration: 1300,
      easing: Easing.out(Easing.cubic),
    });
    halo.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 1800, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [score]);

  const animatedProps = useAnimatedProps(() => {
    "worklet";
    const filled = arcLength * progress.value;
    return {
      strokeDasharray: `${filled} ${circumference - filled}`,
    };
  });

  const haloStyle = useAnimatedStyle(() => ({
    opacity: 0.25 + halo.value * 0.35,
    transform: [{ scale: 0.94 + halo.value * 0.06 }],
  }));

  const cx = size / 2;
  const cy = size / 2;

  // Tick marks around the 270° arc
  const ticks = useMemo(() => {
    const arr: {
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      major: boolean;
    }[] = [];
    const total = 36;
    const startAngle = 135;
    const sweep = 270;
    const inner = radius - GAUGE_STROKE / 2 - 5;
    const outer = inner - (Math.round(size * 0.022) + 2);
    for (let i = 0; i <= total; i++) {
      const angle = ((startAngle + (sweep * i) / total) * Math.PI) / 180;
      const major = i % 6 === 0;
      arr.push({
        x1: cx + Math.cos(angle) * inner,
        y1: cy + Math.sin(angle) * inner,
        x2: cx + Math.cos(angle) * (major ? outer - 3 : outer),
        y2: cy + Math.sin(angle) * (major ? outer - 3 : outer),
        major,
      });
    }
    return arr;
  }, [cx, cy, radius, size]);

  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* Pulsing halo */}
      <Animated.View
        style={[
          {
            position: "absolute",
            width: size * 0.82,
            height: size * 0.82,
            borderRadius: size * 0.41,
            backgroundColor: color,
          },
          haloStyle,
        ]}
      />
      <Svg
        width={size}
        height={size}
        style={{ transform: [{ rotate: "0deg" }] }}
      >
        <Defs>
          <RadialGradient id="gaugeGlow" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={color} stopOpacity="0.35" />
            <Stop offset="70%" stopColor={color} stopOpacity="0.05" />
            <Stop offset="100%" stopColor={color} stopOpacity="0" />
          </RadialGradient>
        </Defs>

        {/* Soft inner glow disc */}
        <Circle cx={cx} cy={cy} r={radius * 0.86} fill="url(#gaugeGlow)" />

        {/* Tick marks */}
        <G>
          {ticks.map((tk, i) => (
            <Line
              key={i}
              x1={tk.x1}
              y1={tk.y1}
              x2={tk.x2}
              y2={tk.y2}
              stroke={C.gaugeTick}
              strokeWidth={tk.major ? 1.6 : 1}
              strokeLinecap="round"
              opacity={tk.major ? 0.7 : 0.35}
            />
          ))}
        </G>

        {/* Track */}
        <Circle
          cx={cx}
          cy={cy}
          r={radius}
          stroke={C.track}
          strokeWidth={GAUGE_STROKE}
          fill="none"
          strokeDasharray={`${arcLength} ${circumference - arcLength}`}
          strokeLinecap="round"
          transform={`rotate(135 ${cx} ${cy})`}
        />

        {/* Progress */}
        <AnimatedCircle
          cx={cx}
          cy={cy}
          r={radius}
          stroke={color}
          strokeWidth={GAUGE_STROKE}
          fill="none"
          animatedProps={animatedProps}
          strokeLinecap="round"
          transform={`rotate(135 ${cx} ${cy})`}
        />

        {/* Leading dot */}
        <Circle
          cx={cx}
          cy={cy}
          r={GAUGE_STROKE / 2 + 1}
          fill={C.gaugeDot}
          opacity={0.9}
          transform={`rotate(${135 + (270 * clamp(score, 0, 100)) / 100} ${cx} ${cy}) translate(${cx + radius - cx} 0)`}
          // Note: dot positioning via transform above; kept subtle.
        />
      </Svg>
    </View>
  );
}

// ─── Animated progress bar ────────────────────────────────────────────────────

function ProgressBar({
  value,
  color,
  height = 6,
  delay = 0,
}: {
  value: number;
  color: string;
  height?: number;
  delay?: number;
}) {
  const C = useMeterColors();
  const widthPct = useSharedValue(0);

  useEffect(() => {
    widthPct.value = withDelay(
      delay,
      withTiming(clamp(value, 0, 100), {
        duration: 900,
        easing: Easing.out(Easing.cubic),
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const animStyle = useAnimatedProps(() => ({
    width: `${widthPct.value}%` as `${number}%`,
  }));

  return (
    <View
      style={{
        height,
        borderRadius: height / 2,
        backgroundColor: C.track,
        overflow: "hidden",
      }}
    >
      <Animated.View
        style={[
          {
            height: "100%",
            borderRadius: height / 2,
            backgroundColor: color,
            shadowColor: color,
            shadowOpacity: 0.6,
            shadowRadius: 6,
            shadowOffset: { width: 0, height: 0 },
          },
          animStyle,
        ]}
      />
    </View>
  );
}

// ─── Small shared pieces ──────────────────────────────────────────────────────

function IconBadge({
  icon,
  color,
  size,
}: {
  icon: IconName;
  color: string;
  size: number;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.34,
        backgroundColor: `${color}1F`,
        borderWidth: 1,
        borderColor: `${color}3D`,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Ionicons name={icon} size={size * 0.52} color={color} />
    </View>
  );
}

function ScoreRow({
  label,
  value,
  color,
  icon,
  delay = 0,
}: {
  label: string;
  value: number;
  color: string;
  icon: IconName;
  delay?: number;
}) {
  const t = useAppTheme();
  const C = useMeterColors();
  return (
    <View style={{ gap: 8 }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: t.spacing.sm,
        }}
      >
        <IconBadge icon={icon} color={color} size={t.ms(30)} />
        <AppText
          style={{
            flex: 1,
            fontFamily: FONT.medium,
            fontSize: t.fs(13),
            color: C.textSecondary,
          }}
          numberOfLines={1}
        >
          {label}
        </AppText>
        <AppText
          style={{
            fontFamily: FONT.semi,
            fontSize: t.fs(13),
            color,
            fontVariant: ["tabular-nums"],
          }}
        >
          {Math.round(value)}%
        </AppText>
      </View>
      <ProgressBar value={value} color={color} delay={delay} />
    </View>
  );
}

// ─── Compatibility dimension row (tap to expand) ─────────────────────────────

function CompatibilityDimensionCard({
  dimKey,
  dimension,
  partnerName,
  index,
  defaultExpanded,
}: {
  dimKey: string;
  dimension: CompatibilityDimension;
  partnerName: string;
  index: number;
  defaultExpanded: boolean;
}) {
  const t = useAppTheme();
  const C = useMeterColors();
  const meta = friendlyDimMeta(dimKey);
  const score = clamp(dimension.compatibilityScore ?? 0, 0, 100);
  const color = getScoreColor(score, C);
  const growthAreas = dimension.growthAreas ?? [];
  const considerations = dimension.considerations ?? [];
  const hasDetails = growthAreas.length > 0 || considerations.length > 0;
  const [expanded, setExpanded] = useState(defaultExpanded && hasDetails);
  const partnerFirstName = partnerName.split(" ")[0] || "Match";
  const pressScale = useSharedValue(1);

  const toggle = () => {
    if (!hasDetails) return;
    selectionHaptic();
    setExpanded((v) => !v);
  };

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.get() }],
  }));

  return (
    <Animated.View
      entering={FadeInDown.delay(Math.min(index, 6) * 55).duration(340)}
    >
      <Animated.View style={cardStyle}>
        <Pressable
          onPressIn={() => {
            pressScale.set(withSpring(0.985, { damping: 18, stiffness: 260 }));
          }}
          onPressOut={() => {
            pressScale.set(withSpring(1, { damping: 18, stiffness: 260 }));
          }}
          onPress={toggle}
          disabled={!hasDetails}
          accessibilityRole={hasDetails ? "button" : "text"}
          accessibilityState={{ expanded }}
          accessibilityLabel={`${meta.label}, ${formatScore(score)} percent`}
        >
          <View
            style={{
              backgroundColor: C.glass,
              borderRadius: t.radii.lg + 4,
              borderWidth: 1,
              borderColor: expanded ? `${color}55` : C.glassEdge,
              overflow: "hidden",
            }}
          >
            <LinearGradient
              colors={[
                expanded ? `${color}1F` : C.glassSheen,
                C.glassSheenSoft,
              ]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            />

            <View
              style={{
                padding: t.spacing.md,
                gap: t.spacing.sm + 2,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: t.spacing.sm + 2,
                }}
              >
                <IconBadge icon={meta.icon} color={color} size={t.ms(38)} />
                <View style={{ flex: 1 }}>
                  <AppText
                    style={{
                      fontFamily: FONT.semi,
                      fontSize: t.fs(14),
                      color: C.textPrimary,
                    }}
                    numberOfLines={1}
                  >
                    {meta.label}
                  </AppText>
                  <AppText
                    style={{
                      fontFamily: FONT.regular,
                      fontSize: t.fs(11.5),
                      color: C.textMuted,
                      marginTop: 1,
                    }}
                  >
                    Weighted {dimension.weight}% of total
                  </AppText>
                </View>
                <AppText
                  style={{
                    fontFamily: FONT.bold,
                    fontSize: t.fs(19),
                    color,
                    fontVariant: ["tabular-nums"],
                  }}
                >
                  {formatScore(score)}%
                </AppText>
                {hasDetails ? (
                  <View
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 12,
                      backgroundColor: C.iconChipBg,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Ionicons
                      name={expanded ? "chevron-up" : "chevron-down"}
                      size={t.ms(14)}
                      color={C.textSecondary}
                    />
                  </View>
                ) : null}
              </View>

              <ProgressBar
                value={score}
                color={color}
                height={7}
                delay={index * 60}
              />

              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  paddingHorizontal: 2,
                }}
              >
                <AppText
                  style={{
                    fontFamily: FONT.regular,
                    fontSize: t.fs(11.5),
                    color: C.textSecondary,
                  }}
                >
                  You · {formatSubScore(dimension.userAScore)}/
                  {dimension.weight}
                </AppText>
                <AppText
                  style={{
                    fontFamily: FONT.regular,
                    fontSize: t.fs(11.5),
                    color: C.textSecondary,
                  }}
                >
                  {partnerFirstName} · {formatSubScore(dimension.userBScore)}/
                  {dimension.weight}
                </AppText>
              </View>
            </View>

            {expanded ? (
              <Animated.View
                entering={FadeIn.duration(240)}
                style={{
                  paddingHorizontal: t.spacing.md,
                  paddingBottom: t.spacing.md,
                  paddingTop: t.spacing.sm + 2,
                  gap: t.spacing.sm + 2,
                  borderTopWidth: 1,
                  borderTopColor: C.insetBorder,
                  backgroundColor: C.insetBg,
                }}
              >
                {growthAreas.map((area, i) => (
                  <View
                    key={`g-${area}-${i}`}
                    style={{
                      flexDirection: "row",
                      gap: 10,
                      alignItems: "flex-start",
                      backgroundColor: C.growthBg,
                      borderRadius: 12,
                      padding: 10,
                      borderWidth: 1,
                      borderColor: C.growthBorder,
                    }}
                  >
                    <Ionicons
                      name="trending-up-outline"
                      size={t.ms(15)}
                      color={C.warn}
                      style={{ marginTop: 2 }}
                    />
                    <AppText
                      style={{
                        flex: 1,
                        fontFamily: FONT.regular,
                        fontSize: t.fs(12.5),
                        lineHeight: t.fs(12.5) * 1.55,
                        color: C.bodyText,
                      }}
                    >
                      <AppText
                        style={{
                          fontFamily: FONT.semi,
                          fontSize: t.fs(12.5),
                          color: C.strongWarnText,
                        }}
                      >
                        Room to grow ·{" "}
                      </AppText>
                      {area}
                    </AppText>
                  </View>
                ))}
                {considerations.map((note, i) => (
                  <View
                    key={`c-${note}-${i}`}
                    style={{
                      flexDirection: "row",
                      gap: 10,
                      alignItems: "flex-start",
                      backgroundColor: C.considerBg,
                      borderRadius: 12,
                      padding: 10,
                      borderWidth: 1,
                      borderColor: C.considerBorder,
                    }}
                  >
                    <Ionicons
                      name="information-circle-outline"
                      size={t.ms(15)}
                      color={C.accent}
                      style={{ marginTop: 2 }}
                    />
                    <AppText
                      style={{
                        flex: 1,
                        fontFamily: FONT.regular,
                        fontSize: t.fs(12.5),
                        lineHeight: t.fs(12.5) * 1.55,
                        color: C.bodyText,
                      }}
                    >
                      {note}
                    </AppText>
                  </View>
                ))}
              </Animated.View>
            ) : null}
          </View>
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

// ─── Highlight tile (best match / needs talk) ─────────────────────────────────

function HighlightTile({
  title,
  label,
  score,
  icon,
  color,
  delay = 0,
}: {
  title: string;
  label: string;
  score: number;
  icon: IconName;
  color: string;
  delay?: number;
}) {
  const t = useAppTheme();
  const C = useMeterColors();
  return (
    <Animated.View
      entering={FadeInDown.delay(delay).duration(360)}
      style={{ flex: 1 }}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: `${color}12`,
          borderWidth: 1,
          borderColor: `${color}33`,
          borderRadius: t.radii.lg + 4,
          padding: t.spacing.md,
          gap: 8,
          overflow: "hidden",
        }}
      >
        <LinearGradient
          colors={[`${color}26`, "transparent"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.6, y: 1 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
          <View
            style={{
              width: 24,
              height: 24,
              borderRadius: 12,
              backgroundColor: `${color}26`,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name={icon} size={t.ms(14)} color={color} />
          </View>
          <AppText
            style={{
              fontFamily: FONT.semi,
              fontSize: t.fs(11.5),
              color,
              letterSpacing: 0.2,
            }}
          >
            {title}
          </AppText>
        </View>
        <AppText
          style={{
            fontFamily: FONT.semi,
            fontSize: t.fs(13.5),
            color: C.textPrimary,
            lineHeight: t.fs(13.5) * 1.35,
          }}
          numberOfLines={2}
        >
          {label}
        </AppText>
        <View
          style={{
            flexDirection: "row",
            alignItems: "baseline",
            gap: 4,
          }}
        >
          <AppText
            style={{
              fontFamily: FONT.bold,
              fontSize: t.fs(17),
              color,
              fontVariant: ["tabular-nums"],
            }}
          >
            {formatScore(score)}%
          </AppText>
          <AppText
            style={{
              fontFamily: FONT.regular,
              fontSize: t.fs(11.5),
              color: C.textMuted,
            }}
          >
            match
          </AppText>
        </View>
      </View>
    </Animated.View>
  );
}

// ─── Shimmer skeleton ─────────────────────────────────────────────────────────

function ShimmerBlock({
  width,
  height,
  style,
}: {
  width: number | `${number}%`;
  height: number;
  style?: object;
}) {
  const C = useMeterColors();
  const shimmer = useSharedValue(0);

  useEffect(() => {
    shimmer.value = withRepeat(
      withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.quad) }),
      -1,
      false,
    );
  }, [shimmer]);

  const shimmerStyle = useAnimatedStyle(() => ({
    opacity: 0.35 + shimmer.value * 0.4,
  }));

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius: 10,
          backgroundColor: C.skeleton,
        },
        style,
        shimmerStyle,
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
        gap: t.spacing.lg,
        paddingTop: t.spacing.lg,
      }}
    >
      <ShimmerBlock width={190} height={190} style={{ borderRadius: 95 }} />
      <ShimmerBlock width={160} height={30} style={{ borderRadius: 15 }} />
      <ShimmerBlock width="72%" height={18} />
      <View
        style={{ width: "100%", gap: t.spacing.md, marginTop: t.spacing.sm }}
      >
        {[1, 2, 3, 4].map((i) => (
          <ShimmerBlock
            key={i}
            width="100%"
            height={96}
            style={{ borderRadius: 20 }}
          />
        ))}
      </View>
    </View>
  );
}

// ─── Not assessed state ───────────────────────────────────────────────────────

function NotAssessedState({
  onStart,
  title = "Find out how ready you are",
  body = "Answer a short AI-guided questionnaire. It takes a few minutes and shows how ready you are to start a new chapter.",
  ctaLabel = "Start assessment",
  secondaryLabel,
  onSecondary,
}: {
  onStart: () => void;
  title?: string;
  body?: string;
  ctaLabel?: string;
  secondaryLabel?: string;
  onSecondary?: () => void;
}) {
  const t = useAppTheme();
  const C = useMeterColors();
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 1600, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
  }, [pulse]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + pulse.value * 0.08 }],
    opacity: 0.45 + pulse.value * 0.35,
  }));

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
          width: t.ms(112),
          height: t.ms(112),
          alignItems: "center",
          justifyContent: "center",
          marginBottom: t.spacing.sm,
        }}
      >
        <Animated.View
          style={[
            {
              position: "absolute",
              width: t.ms(112),
              height: t.ms(112),
              borderRadius: t.ms(56),
              backgroundColor: "rgba(137,68,255,0.22)",
            },
            pulseStyle,
          ]}
        />
        <View
          style={{
            width: t.ms(84),
            height: t.ms(84),
            borderRadius: t.ms(42),
            backgroundColor: "rgba(137,68,255,0.28)",
            borderWidth: 1.5,
            borderColor: "rgba(192,132,252,0.55)",
            alignItems: "center",
            justifyContent: "center",
            shadowColor: C.accent,
            shadowOpacity: 0.55,
            shadowRadius: 22,
            shadowOffset: { width: 0, height: 0 },
          }}
        >
          <Ionicons name="flash-outline" size={t.ms(34)} color={C.accentSoft} />
        </View>
      </View>

      <AppText
        style={{
          fontFamily: FONT.bold,
          fontSize: t.fs(23),
          color: C.textPrimary,
          textAlign: "center",
          letterSpacing: -0.3,
        }}
      >
        {title}
      </AppText>
      <AppText
        style={{
          fontFamily: FONT.regular,
          fontSize: t.fs(14),
          color: C.textSecondary,
          textAlign: "center",
          lineHeight: t.fs(14) * 1.65,
          maxWidth: 320,
        }}
      >
        {body}
      </AppText>

      <Pressable
        onPress={onStart}
        accessibilityRole="button"
        accessibilityLabel={ctaLabel}
        style={{
          marginTop: t.spacing.lg,
          backgroundColor: C.ctaBg,
          borderRadius: t.radii.pill,
          paddingHorizontal: t.spacing.xl + 6,
          paddingVertical: t.spacing.md + 2,
          flexDirection: "row",
          alignItems: "center",
          gap: t.spacing.sm,
          // opacity: pressed ? 0.88 : 1,
          shadowColor: C.ctaBg,
          shadowOpacity: 0.28,
          shadowRadius: 22,
          shadowOffset: { width: 0, height: 6 },
        }}
      >
        <Ionicons
          name="sparkles-outline"
          size={t.iconSizes.sm}
          color={C.ctaFg}
        />
        <AppText
          style={{
            fontFamily: FONT.semi,
            fontSize: t.fs(15),
            color: C.ctaFg,
          }}
        >
          {ctaLabel}
        </AppText>
      </Pressable>

      {secondaryLabel && onSecondary ? (
        <Pressable
          onPress={onSecondary}
          accessibilityRole="button"
          accessibilityLabel={secondaryLabel}
          style={{
            marginTop: t.spacing.xs,
            paddingHorizontal: t.spacing.lg,
            paddingVertical: t.spacing.sm,
          }}
        >
          <AppText
            style={{
              fontFamily: FONT.medium,
              fontSize: t.fs(14),
              color: C.textSecondary,
            }}
          >
            {secondaryLabel}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

// ─── Compatibility error state ────────────────────────────────────────────────

function CompatibilityErrorState({
  onRetry,
  onContinueSwiping,
  title = "Couldn't load the score",
  body = "Your like was saved. Check your connection and try again, or go back and keep swiping.",
  secondaryLabel = "Keep swiping",
}: {
  onRetry: () => void;
  onContinueSwiping: () => void;
  title?: string;
  body?: string;
  secondaryLabel?: string;
}) {
  const t = useAppTheme();
  const C = useMeterColors();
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
          width: t.ms(84),
          height: t.ms(84),
          borderRadius: t.ms(42),
          backgroundColor: "rgba(248,113,113,0.12)",
          borderWidth: 1.5,
          borderColor: "rgba(248,113,113,0.34)",
          alignItems: "center",
          justifyContent: "center",
          shadowColor: C.bad,
          shadowOpacity: 0.4,
          shadowRadius: 20,
          shadowOffset: { width: 0, height: 0 },
        }}
      >
        <Ionicons name="cloud-offline-outline" size={t.ms(34)} color={C.bad} />
      </View>

      <AppText
        style={{
          fontFamily: FONT.bold,
          fontSize: t.fs(19),
          color: C.textPrimary,
          textAlign: "center",
          letterSpacing: -0.2,
        }}
      >
        {title}
      </AppText>
      <AppText
        style={{
          fontFamily: FONT.regular,
          fontSize: t.fs(13.5),
          color: C.textSecondary,
          textAlign: "center",
          lineHeight: t.fs(13.5) * 1.6,
          maxWidth: 320,
        }}
      >
        {body}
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
          style={{
            backgroundColor: C.glass,
            borderWidth: 1,
            borderColor: C.glassEdge,
            borderRadius: t.radii.pill,
            paddingHorizontal: t.spacing.lg,
            paddingVertical: t.spacing.sm + 4,
            // opacity: pressed ? 0.8 : 1,
          }}
        >
          <AppText
            style={{
              fontFamily: FONT.semi,
              fontSize: t.fs(14),
              color: C.textPrimary,
            }}
          >
            {secondaryLabel}
          </AppText>
        </Pressable>

        <Pressable
          onPress={onRetry}
          accessibilityRole="button"
          style={{
            backgroundColor: C.ctaBg,
            borderRadius: t.radii.pill,
            paddingHorizontal: t.spacing.lg,
            paddingVertical: t.spacing.sm + 4,
            // opacity: pressed ? 0.85 : 1,
            shadowColor: C.ctaBg,
            shadowOpacity: 0.22,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 4 },
          }}
        >
          <AppText
            style={{
              fontFamily: FONT.semi,
              fontSize: t.fs(14),
              color: C.ctaFg,
            }}
          >
            Try again
          </AppText>
        </Pressable>
      </View>
    </View>
  );
}

// ─── Section heading ──────────────────────────────────────────────────────────

function SectionHeading({
  title,
  hint,
  delay = 0,
}: {
  title: string;
  hint?: string;
  delay?: number;
}) {
  const t = useAppTheme();
  const C = useMeterColors();
  return (
    <Animated.View
      entering={FadeInDown.delay(delay).duration(320)}
      style={{
        flexDirection: "row",
        alignItems: "baseline",
        justifyContent: "space-between",
        paddingHorizontal: 2,
      }}
    >
      <AppText
        style={{
          fontFamily: FONT.semi,
          fontSize: t.fs(15),
          color: C.textPrimary,
          letterSpacing: -0.1,
        }}
      >
        {title}
      </AppText>
      {hint ? (
        <AppText
          style={{
            fontFamily: FONT.regular,
            fontSize: t.fs(11.5),
            color: C.textMuted,
          }}
        >
          {hint}
        </AppText>
      ) : null}
    </Animated.View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function RestartMeterScreen() {
  const params = useLocalSearchParams<{
    userId?: string | string[];
    userName?: string | string[];
    userPhoto?: string | string[];
  }>();
  const first = (v?: string | string[]) =>
    Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
  const targetUserId = first(params.userId);
  const targetUserName = first(params.userName);
  const targetUserPhoto = first(params.userPhoto);

  const isCompatibilityMode = Boolean(targetUserId);

  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const t = useAppTheme();
  const C = useMeterColors();

  const selfMeterQuery = useRestartMeter();
  const progressQuery = useAssessmentProgress();
  const compatibilityQuery = useCompatibilityScore(
    isCompatibilityMode ? targetUserId : undefined,
  );

  const answered = progressQuery.data?.answered ?? 0;
  const totalQuestions = progressQuery.data?.total ?? 0;
  const hasProgress = answered > 0;
  // Progress is authoritative for "already finished" — it protects the
  // fill-assessment card from flashing if the meter request is still stale.
  const assessmentDone = totalQuestions > 0 && answered >= totalQuestions;

  const goBack = useCallback(() => {
    selectionHaptic();
    if (router.canGoBack()) router.back();
    else router.replace("/matches");
  }, []);

  const goToChatbot = useCallback(() => {
    selectionHaptic();
    if (isCompatibilityMode) {
      router.push({
        pathname: "/screen/ai-chatbot",
        params: {
          returnTo: "restart-meter",
          userId: targetUserId,
          ...(targetUserName ? { userName: targetUserName } : {}),
          ...(targetUserPhoto ? { userPhoto: targetUserPhoto } : {}),
        },
      });
      return;
    }

    // After the assessment, come back to the meter instead of the home tab.
    router.push({
      pathname: "/screen/ai-chatbot",
      params: { returnTo: "restart-meter" },
    });
  }, [isCompatibilityMode, targetUserId, targetUserName, targetUserPhoto]);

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
      zIndex: 2,
    },
    backBtn: {
      width: th.minTouchTarget,
      height: th.minTouchTarget,
      alignItems: "center" as const,
      justifyContent: "center" as const,
      borderRadius: th.radii.pill,
      backgroundColor: C.glassStrong,
      borderWidth: 1,
      borderColor: C.glassEdge,
    },
    headerTitle: {
      fontFamily: FONT.semi,
      fontSize: th.fs(18),
      color: C.textPrimary,
      flex: 1,
      letterSpacing: -0.2,
    },
    aiPill: {
      flexDirection: "row" as const,
      alignItems: "center" as const,
      gap: 4,
      backgroundColor: "rgba(192,132,252,0.14)",
      borderRadius: th.radii.pill,
      paddingHorizontal: th.spacing.sm + 2,
      paddingVertical: 5,
      borderWidth: 1,
      borderColor: "rgba(192,132,252,0.32)",
    },
    aiText: {
      fontFamily: FONT.semi,
      fontSize: th.fs(11),
      color: C.accentSoft,
      letterSpacing: 0.2,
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
      fontFamily: FONT.bold,
      fontSize: th.fs(48),
      color: C.textPrimary,
      lineHeight: Math.round(th.fs(48) * 1.12),
      fontVariant: ["tabular-nums"] as const,
      letterSpacing: -1,
      textShadowColor: C.scoreShadow,
      textShadowRadius: 12,
      textShadowOffset: { width: 0, height: 2 },
    },
    scoreLabel: {
      fontFamily: FONT.regular,
      fontSize: th.fs(12),
      color: C.textMuted,
      letterSpacing: 0.3,
    },
    levelPill: {
      flexDirection: "row" as const,
      alignItems: "center" as const,
      gap: 7,
      borderRadius: th.radii.pill,
      borderWidth: 1,
      paddingHorizontal: th.spacing.md,
      paddingVertical: th.spacing.xs + 2,
    },
    levelText: {
      fontFamily: FONT.semi,
      fontSize: th.fs(13),
    },
    heroDesc: {
      fontFamily: FONT.regular,
      fontSize: th.fs(13.5),
      color: C.textSecondary,
      textAlign: "center" as const,
      lineHeight: th.fs(13.5) * 1.6,
      paddingHorizontal: th.spacing.md,
      maxWidth: 340,
    },
    section: {
      backgroundColor: C.glass,
      borderRadius: th.radii.xl + 2,
      borderWidth: 1,
      borderColor: C.glassEdge,
      padding: th.spacing.lg,
      gap: th.spacing.md,
    },
    sectionTitle: {
      fontFamily: FONT.semi,
      fontSize: th.fs(15),
      color: C.textPrimary,
    },
    cta: {
      backgroundColor: C.ctaBg,
      borderRadius: th.radii.pill,
      paddingVertical: th.spacing.md + 2,
      flexDirection: "row" as const,
      alignItems: "center" as const,
      justifyContent: "center" as const,
      gap: th.spacing.sm,
      shadowColor: C.ctaBg,
      shadowOpacity: 0.2,
      shadowRadius: 18,
      shadowOffset: { width: 0, height: 6 },
    },
    ctaOutline: {
      borderRadius: th.radii.pill,
      borderWidth: 1,
      borderColor: C.glassEdge,
      backgroundColor: C.glass,
      paddingVertical: th.spacing.md + 2,
      flexDirection: "row" as const,
      alignItems: "center" as const,
      justifyContent: "center" as const,
      gap: th.spacing.sm,
    },
    ctaText: {
      fontFamily: FONT.semi,
      fontSize: th.fs(15),
      color: C.ctaFg,
      letterSpacing: 0.1,
    },
    ctaOutlineText: {
      fontFamily: FONT.semi,
      fontSize: th.fs(15),
      color: C.textPrimary,
      letterSpacing: 0.1,
    },
  }));

  const gaugeSize = Math.min(width * 0.6, 232);

  const compat = compatibilityQuery.data;
  const breakdownEntries = useMemo(
    () => Object.entries(compat?.dimensionalBreakdown ?? {}),
    [compat?.dimensionalBreakdown],
  );
  const { bestDim, weakestDim } = useMemo(() => {
    if (breakdownEntries.length < 2) return { bestDim: null, weakestDim: null };
    const sorted = [...breakdownEntries].sort(
      (a, b) => (b[1].compatibilityScore ?? 0) - (a[1].compatibilityScore ?? 0),
    );
    return {
      bestDim: sorted[0] ?? null,
      weakestDim: sorted[sorted.length - 1] ?? null,
    };
  }, [breakdownEntries]);

  // ── Compatibility mode ──────────────────────────────────────────────────────
  if (isCompatibilityMode) {
    const overallScore = clamp(compat?.overallScore ?? 0, 0, 100);
    const tierVisual = getTierVisual(overallScore, C);
    const tierLabel = compat?.compatibilityTier || "Compatibility score";
    const calculatedTime = formatCalculatedAt(compat?.calculatedAt);
    const displayName = targetUserName || "this member";

    // The score can't be computed until the signed-in user finishes their
    // questionnaire. Show the assessment CTA instead of a load error.
    const assessmentMissing =
      !assessmentDone &&
      selfMeterQuery.isError &&
      isAssessmentMissingError(selfMeterQuery.error);
    const waitingForAssessmentCheck =
      compatibilityQuery.isError && selfMeterQuery.isPending;

    return (
      <View style={styles.container}>
        <StatusBar style={t.isDark ? "light" : "dark"} />
        <LinearGradient
          colors={[C.bgTop, C.bgMid, C.bgBottom]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.3, y: 1 }}
          style={styles.container}
        >
          <AmbientBackdrop />

          <View style={styles.header}>
            <PressableOpacity
              onPress={goBack}
              pressedOpacity={0.7}
              pressedScale={0.94}
              style={styles.backBtn}
              accessibilityRole="button"
              accessibilityLabel="Back to continue swiping"
            >
              <Ionicons
                name="chevron-back"
                size={t.iconSizes.md}
                color={C.textPrimary}
              />
            </PressableOpacity>
            <AppText style={styles.headerTitle}>Restart Meter</AppText>
            <View style={styles.aiPill}>
              <Ionicons name="sparkles" size={t.ms(11)} color={C.accentSoft} />
              <AppText style={styles.aiText}>AI match</AppText>
            </View>
          </View>

          {compatibilityQuery.isPending || waitingForAssessmentCheck ? (
            <LoadingSkeleton />
          ) : compatibilityQuery.isError || !compat ? (
            assessmentMissing ? (
              <NotAssessedState
                onStart={goToChatbot}
                title="Fill in your assessment first"
                body={`Answer a few quick questions in Restart AI to see how compatible you and ${displayName} are.`}
                ctaLabel={
                  hasProgress ? "Retake assessment" : "Start assessment"
                }
                secondaryLabel="Keep swiping"
                onSecondary={goBack}
              />
            ) : (
              <CompatibilityErrorState
                onRetry={() => void compatibilityQuery.refetch()}
                onContinueSwiping={goBack}
              />
            )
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
                    tintColor={C.textMuted}
                  />
                }
              >
                {/* Hero: avatar, names, gauge */}
                <Animated.View
                  entering={FadeIn.duration(420)}
                  style={styles.gaugeSection}
                >
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: "/screen/profile/[id]",
                        params: { id: targetUserId },
                      })
                    }
                    accessibilityRole="button"
                    accessibilityLabel={`View ${displayName}'s profile`}
                    style={{
                      alignItems: "center",
                      gap: 8,
                      // opacity: pressed ? 0.82 : 1,
                    }}
                  >
                    <View
                      style={{
                        width: t.ms(72),
                        height: t.ms(72),
                        borderRadius: t.ms(36),
                        padding: 3,
                        borderWidth: 2,
                        borderColor: `${tierVisual.color}AA`,
                        shadowColor: tierVisual.color,
                        shadowOpacity: 0.5,
                        shadowRadius: 16,
                        shadowOffset: { width: 0, height: 0 },
                      }}
                    >
                      <View
                        style={{
                          flex: 1,
                          borderRadius: t.ms(33),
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
                              fontFamily: FONT.bold,
                              fontSize: t.fs(20),
                              color: "#fff",
                            }}
                          >
                            {getInitials(displayName)}
                          </AppText>
                        )}
                      </View>
                    </View>
                    <View style={{ alignItems: "center" }}>
                      <AppText
                        style={{
                          fontFamily: FONT.semi,
                          fontSize: t.fs(15.5),
                          color: C.textPrimary,
                          letterSpacing: -0.1,
                        }}
                        numberOfLines={1}
                      >
                        You &amp; {displayName}
                      </AppText>
                      <AppText
                        style={{
                          fontFamily: FONT.regular,
                          fontSize: t.fs(11.5),
                          color: C.textMuted,
                          marginTop: 1,
                        }}
                      >
                        {calculatedTime
                          ? `Calculated ${calculatedTime} · View profile`
                          : "View profile"}
                      </AppText>
                    </View>
                  </Pressable>

                  <View style={{ marginTop: t.spacing.sm }}>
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
                        backgroundColor: tierVisual.color + "1F",
                        borderColor: tierVisual.color + "55",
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

                  <AppText style={styles.heroDesc}>{tierVisual.desc}</AppText>
                </Animated.View>

                {/* Highlights */}
                {bestDim && weakestDim ? (
                  <View style={{ flexDirection: "row", gap: t.spacing.sm + 2 }}>
                    <HighlightTile
                      title="Strongest bond"
                      label={friendlyDimMeta(bestDim[0]).label}
                      score={bestDim[1].compatibilityScore ?? 0}
                      icon="checkmark-circle"
                      color={C.good}
                      delay={100}
                    />
                    <HighlightTile
                      title="Worth a chat"
                      label={friendlyDimMeta(weakestDim[0]).label}
                      score={weakestDim[1].compatibilityScore ?? 0}
                      icon="chatbubble-ellipses"
                      color={C.warn}
                      delay={160}
                    />
                  </View>
                ) : null}

                {/* Breakdown */}
                {breakdownEntries.length > 0 ? (
                  <View style={{ gap: t.spacing.sm + 4 }}>
                    <SectionHeading
                      title="Compatibility breakdown"
                      hint="Tap a card for details"
                      delay={200}
                    />

                    {breakdownEntries.map(([key, dim], index) => (
                      <CompatibilityDimensionCard
                        key={key}
                        dimKey={key}
                        dimension={dim}
                        partnerName={displayName}
                        index={index}
                        defaultExpanded={weakestDim?.[0] === key}
                      />
                    ))}
                  </View>
                ) : null}
              </ScrollView>

              {/* Sticky bottom CTA */}
              <View
                style={{
                  paddingHorizontal: t.spacing.lg,
                  paddingTop: t.spacing.sm + 2,
                  paddingBottom: Math.max(insets.bottom, t.spacing.md),
                  borderTopWidth: 1,
                  borderTopColor: C.border,
                  backgroundColor: C.footerBg,
                }}
              >
                <Pressable
                  onPress={goBack}
                  accessibilityRole="button"
                  accessibilityLabel="Continue swiping"
                  // style={({ pressed }) => [
                  //   styles.cta,
                  //   {
                  //     opacity: pressed ? 0.88 : 1,
                  //     transform: [{ scale: pressed ? 0.985 : 1 }],
                  //   },
                  // ]}
                  style={styles.cta}
                >
                  <Ionicons
                    name="arrow-back"
                    size={t.iconSizes.sm}
                    color={C.ctaFg}
                  />
                  <AppText style={styles.ctaText}>Continue swiping</AppText>
                </Pressable>
              </View>
            </>
          )}
        </LinearGradient>
      </View>
    );
  }

  // ── Self readiness mode ─────────────────────────────────────────────────────
  const meter = selfMeterQuery.data;
  const assessed =
    Boolean(meter?.assessmentCompleted) && typeof meter?.score === "number";
  const score = clamp(Math.round(meter?.score ?? 0), 0, 100);
  const info = getLevelInfo(meter?.level ?? "low", C);
  const dimensions = meter?.breakdown ?? {};

  console.log("meter------------>", meter);
  const dimEntries = Object.entries(dimensions)
    .map(([key, val]) => ({
      key,
      value: typeof val === "number" ? val : 0,
      meta: friendlyDimMeta(key),
    }))
    .sort((a, b) => b.value - a.value);
  const hasDimensions = dimEntries.length > 0;
  const topStrengths = dimEntries.slice(0, 2);
  const nurtureAreas = dimEntries.slice(-2).reverse();
  const ctaInk = t.isDark ? "#3B1F6E" : "#FFFFFF";
  return (
    <View style={styles.container}>
      <StatusBar style={t.isDark ? "light" : "dark"} />
      <LinearGradient
        colors={[C.bgTop, C.bgMid, C.bgBottom]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.3, y: 1 }}
        style={styles.container}
      >
        <AmbientBackdrop />

        <View style={styles.header}>
          <PressableOpacity
            onPress={goBack}
            pressedOpacity={0.7}
            pressedScale={0.94}
            style={styles.backBtn}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons
              name="chevron-back"
              size={t.iconSizes.md}
              color={C.textPrimary}
            />
          </PressableOpacity>
          <AppText style={styles.headerTitle}>Restart Meter</AppText>
          <View style={styles.aiPill}>
            <Ionicons name="sparkles" size={t.ms(11)} color={C.accentSoft} />
            <AppText style={styles.aiText}>AI</AppText>
          </View>
        </View>

        {selfMeterQuery.isLoading ? (
          <LoadingSkeleton />
        ) : !assessed ? (
          assessmentDone ? (
            <CompatibilityErrorState
              onRetry={() => void selfMeterQuery.refetch()}
              onContinueSwiping={goBack}
              title="Couldn't load your score"
              body="Your assessment is saved. Check your connection and try again."
              secondaryLabel="Go back"
            />
          ) : (
            <NotAssessedState
              onStart={goToChatbot}
              ctaLabel={hasProgress ? "Retake assessment" : "Start assessment"}
              body={
                hasProgress
                  ? `You've answered ${answered}${totalQuestions ? ` of ${totalQuestions}` : ""} questions. Finish the assessment to unlock your readiness score.`
                  : undefined
              }
            />
          )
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
                tintColor={C.textMuted}
              />
            }
          >
            {/* Hero */}
            <Animated.View
              entering={FadeIn.duration(420)}
              style={styles.gaugeSection}
            >
              <View>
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
                    backgroundColor: info.color + "1F",
                    borderColor: info.color + "55",
                  },
                ]}
              >
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: info.color,
                    shadowColor: info.color,
                    shadowOpacity: 0.8,
                    shadowRadius: 6,
                    shadowOffset: { width: 0, height: 0 },
                  }}
                />
                <AppText style={[styles.levelText, { color: info.color }]}>
                  {info.label}
                </AppText>
              </View>

              <AppText style={styles.heroDesc}>{info.desc}</AppText>
            </Animated.View>

            {/* AI insight */}
            {meter?.summary ? (
              <Animated.View entering={FadeInDown.delay(80).duration(360)}>
                <GlassCard
                  radius={t.radii.xl + 2}
                  padding={t.spacing.lg}
                  style={{
                    borderColor: "rgba(192,132,252,0.28)",
                    backgroundColor: "rgba(137,68,255,0.1)",
                    gap: t.spacing.md,
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: t.spacing.sm,
                    }}
                  >
                    <IconBadge
                      icon="sparkles"
                      color={C.accent}
                      size={t.ms(32)}
                    />
                    <AppText
                      style={[styles.sectionTitle, { color: C.accentSoft }]}
                    >
                      What the AI noticed
                    </AppText>
                  </View>
                  <AppText
                    style={{
                      fontFamily: FONT.regular,
                      fontSize: t.fs(13.5),
                      color: C.bodyText,
                      lineHeight: t.fs(13.5) * 1.7,
                    }}
                  >
                    {meter.summary}
                  </AppText>
                </GlassCard>
              </Animated.View>
            ) : null}

            {/* Strengths and areas to nurture */}
            {dimEntries.length >= 4 ? (
              <View style={{ flexDirection: "row", gap: t.spacing.sm + 2 }}>
                <Animated.View
                  entering={FadeInDown.delay(140).duration(360)}
                  style={{ flex: 1 }}
                >
                  <View
                    style={{
                      flex: 1,
                      gap: t.spacing.sm,
                      backgroundColor: `${C.good}12`,
                      borderWidth: 1,
                      borderColor: `${C.good}3D`,
                      borderRadius: t.radii.lg + 4,
                      padding: t.spacing.md,
                      overflow: "hidden",
                    }}
                  >
                    <LinearGradient
                      colors={[`${C.good}29`, "transparent"]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 0.5, y: 1 }}
                      style={StyleSheet.absoluteFill}
                      pointerEvents="none"
                    />
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 7,
                      }}
                    >
                      <Ionicons
                        name="checkmark-circle"
                        size={t.ms(16)}
                        color={C.good}
                      />
                      <AppText
                        style={{
                          fontFamily: FONT.semi,
                          fontSize: t.fs(12.5),
                          color: C.good,
                          letterSpacing: 0.2,
                        }}
                      >
                        Your strengths
                      </AppText>
                    </View>
                    {topStrengths.map((dim) => (
                      <View
                        key={dim.key}
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 7,
                        }}
                      >
                        <View
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: 11,
                            backgroundColor: C.iconChipBg,
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Ionicons
                            name={dim.meta.icon}
                            size={t.ms(12)}
                            color={C.iconChipFg}
                          />
                        </View>
                        <AppText
                          style={{
                            flex: 1,
                            fontFamily: FONT.medium,
                            fontSize: t.fs(12.5),
                            color: C.textPrimary,
                          }}
                          numberOfLines={1}
                        >
                          {dim.meta.label}
                        </AppText>
                      </View>
                    ))}
                  </View>
                </Animated.View>

                <Animated.View
                  entering={FadeInDown.delay(200).duration(360)}
                  style={{ flex: 1 }}
                >
                  <View
                    style={{
                      flex: 1,
                      gap: t.spacing.sm,
                      backgroundColor: `${C.warn}12`,
                      borderWidth: 1,
                      borderColor: `${C.warn}3D`,
                      borderRadius: t.radii.lg + 4,
                      padding: t.spacing.md,
                      overflow: "hidden",
                    }}
                  >
                    <LinearGradient
                      colors={[`${C.warn}29`, "transparent"]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 0.5, y: 1 }}
                      style={StyleSheet.absoluteFill}
                      pointerEvents="none"
                    />
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 7,
                      }}
                    >
                      <Ionicons
                        name="trending-up-outline"
                        size={t.ms(16)}
                        color={C.warn}
                      />
                      <AppText
                        style={{
                          fontFamily: FONT.semi,
                          fontSize: t.fs(12.5),
                          color: C.warn,
                          letterSpacing: 0.2,
                        }}
                      >
                        To nurture
                      </AppText>
                    </View>
                    {nurtureAreas.map((dim) => (
                      <View
                        key={dim.key}
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 7,
                        }}
                      >
                        <View
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: 11,
                            backgroundColor: C.iconChipBg,
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Ionicons
                            name={dim.meta.icon}
                            size={t.ms(12)}
                            color={C.iconChipFg}
                          />
                        </View>
                        <AppText
                          style={{
                            flex: 1,
                            fontFamily: FONT.medium,
                            fontSize: t.fs(12.5),
                            color: C.textPrimary,
                          }}
                          numberOfLines={1}
                        >
                          {dim.meta.label}
                        </AppText>
                      </View>
                    ))}
                  </View>
                </Animated.View>
              </View>
            ) : null}

            {/* Full breakdown */}
            {hasDimensions ? (
              <Animated.View
                entering={FadeInDown.delay(260).duration(360)}
                style={{
                  backgroundColor: C.glass,
                  borderRadius: t.radii.xl + 2,
                  borderWidth: 1,
                  borderColor: C.glassEdge,
                  padding: t.spacing.lg,
                  gap: t.spacing.lg - 2,
                }}
              >
                <AppText style={styles.sectionTitle}>
                  Score by dimension
                </AppText>
                {dimEntries.map((dim, i) => (
                  <ScoreRow
                    key={dim.key}
                    label={dim.meta.label}
                    value={dim.value}
                    color={getScoreColor(dim.value, C)}
                    icon={dim.meta.icon}
                    delay={i * 70}
                  />
                ))}
              </Animated.View>
            ) : null}

            {/* Retake */}

            {!assessed && (
              <View style={styles.cta}>
                <Ionicons
                  name={
                    hasProgress ? "play-circle-outline" : "sparkles-outline"
                  }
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
          </ScrollView>
        )}
      </LinearGradient>
    </View>
  );
}
