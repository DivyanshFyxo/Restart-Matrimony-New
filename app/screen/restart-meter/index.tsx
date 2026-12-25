import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { PressableOpacity } from "@/components/ui/PressableOpacity";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useState } from "react";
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
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { CompatibilityDimension } from "@/api/aiChat";
import {
  getErrorMessage,
  hasHttpStatus,
  isNetworkError,
} from "@/api/client/errorHandler";
import {
  useAssessmentProgress,
  useCompatibilityScore,
  useMyProfile,
  useRestartMeter,
} from "@/api/profile/hooks/useProfile";
import {
  MeterBackdrop,
  MeterGauge,
  MeterInsight,
  MeterRadar,
  MIN_RADAR_AXES,
  useMeterColors,
  type MeterPalette,
} from "@/components/restart-meter";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme, useThemedStyles } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";
import { profileImageSource } from "@/utils/image";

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

/** Dimension scores arrive as points out of the dimension's weight. */
function toPercent(points: number, weight: number): number {
  return weight > 0 ? clamp((points / weight) * 100, 0, 100) : 0;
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

  const animStyle = useAnimatedStyle(() => ({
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
          { height: "100%", borderRadius: height / 2, overflow: "hidden" },
          animStyle,
        ]}
      >
        <LinearGradient
          colors={[`${color}80`, color]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ flex: 1 }}
        />
      </Animated.View>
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

// ─── Two people, one hero ─────────────────────────────────────────────────────

function CoupleAvatars({
  myPhoto,
  myGender,
  theirPhoto,
  theirName,
  color,
}: {
  myPhoto?: string | null;
  myGender?: string | null;
  theirPhoto: string;
  theirName: string;
  color: string;
}) {
  const t = useAppTheme();
  const C = useMeterColors();
  const size = t.ms(76);
  const badge = t.ms(30);
  const frame = {
    width: size,
    height: size,
    borderRadius: size / 2,
    borderWidth: 3,
    overflow: "hidden" as const,
    backgroundColor: C.accentDeep,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  };

  return (
    <View style={{ flexDirection: "row", alignItems: "center" }}>
      <Animated.View
        entering={FadeInDown.delay(60).duration(420)}
        style={[frame, { borderColor: C.you }]}
      >
        <Image
          source={profileImageSource(myPhoto, myGender)}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
      </Animated.View>
      <Animated.View
        entering={FadeInDown.delay(140).duration(420)}
        style={[frame, { borderColor: C.them, marginLeft: -t.ms(14) }]}
      >
        {theirPhoto ? (
          <Image
            source={profileImageSource(theirPhoto)}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
          />
        ) : (
          <AppText
            style={{
              fontFamily: FONT.bold,
              fontSize: t.fs(20),
              color: "#FFFFFF",
            }}
          >
            {getInitials(theirName)}
          </AppText>
        )}
      </Animated.View>
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          bottom: -t.ms(6),
          left: size - t.ms(7) - badge / 2,
          width: badge,
          height: badge,
          borderRadius: badge / 2,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: C.bgTop,
          borderWidth: 1.5,
          borderColor: color,
        }}
      >
        <Ionicons name="heart" size={t.ms(15)} color={C.them} />
      </View>
    </View>
  );
}

// ─── Strengths / areas to nurture ─────────────────────────────────────────────

function DimensionTile({
  title,
  icon,
  color,
  items,
  delay,
}: {
  title: string;
  icon: IconName;
  color: string;
  items: { key: string; value: number; meta: { label: string } }[];
  delay: number;
}) {
  const t = useAppTheme();
  const C = useMeterColors();
  return (
    <Animated.View
      entering={FadeInDown.delay(delay).duration(360)}
      style={{
        flex: 1,
        gap: t.spacing.md,
        padding: t.spacing.lg,
        borderRadius: t.radii.xl,
        borderWidth: 1,
        borderColor: `${color}3D`,
        backgroundColor: `${color}14`,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
        <Ionicons name={icon} size={t.ms(16)} color={color} />
        <AppText
          style={{
            flex: 1,
            fontFamily: FONT.semi,
            fontSize: t.fs(13.5),
            color,
          }}
        >
          {title}
        </AppText>
      </View>
      {items.map((item) => (
        <View key={item.key}>
          <AppText
            style={{
              fontFamily: FONT.bold,
              fontSize: t.fs(18),
              color: C.textPrimary,
              fontVariant: ["tabular-nums"],
            }}
          >
            {Math.round(item.value)}%
          </AppText>
          <AppText
            style={{
              fontFamily: FONT.medium,
              fontSize: t.fs(12.5),
              lineHeight: t.fs(12.5) * 1.45,
              color: C.textSecondary,
            }}
          >
            {item.meta.label}
          </AppText>
        </View>
      ))}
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

  const { data: myProfile } = useMyProfile({ enabled: isCompatibilityMode });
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

  const gaugeSize = Math.min(width * 0.7, 290);
  const radarSize = Math.min(width - t.spacing.lg * 4, 320);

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
          <MeterBackdrop />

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
                      gap: 14,
                      // opacity: pressed ? 0.82 : 1,
                    }}
                  >
                    <CoupleAvatars
                      myPhoto={myProfile?.profilePhoto}
                      myGender={myProfile?.gender}
                      theirPhoto={targetUserPhoto}
                      theirName={displayName}
                      color={tierVisual.color}
                    />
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
                    <MeterGauge
                      score={overallScore}
                      scoreText={formatScore(overallScore)}
                      suffix="%"
                      caption="compatible"
                      color={tierVisual.color}
                      size={gaugeSize}
                    />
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

                {/* Two shapes, one chart */}
                {breakdownEntries.length >= MIN_RADAR_AXES ? (
                  <Animated.View
                    entering={FadeInDown.delay(180).duration(360)}
                    style={styles.section}
                  >
                    <AppText style={styles.sectionTitle}>
                      Where you overlap
                    </AppText>
                    <MeterRadar
                      size={radarSize}
                      axes={breakdownEntries.map(([key]) => ({
                        key,
                        ...friendlyDimMeta(key),
                      }))}
                      series={[
                        {
                          name: "You",
                          color: C.you,
                          values: breakdownEntries.map(([, d]) =>
                            toPercent(d.userAScore, d.weight),
                          ),
                        },
                        {
                          name: displayName.split(" ")[0] || "Match",
                          color: C.them,
                          values: breakdownEntries.map(([, d]) =>
                            toPercent(d.userBScore, d.weight),
                          ),
                        },
                      ]}
                    />
                  </Animated.View>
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

  const dimEntries = Object.entries(dimensions)
    .map(([key, val]) => ({
      key,
      value: typeof val === "number" ? val : 0,
      meta: friendlyDimMeta(key),
    }))
    .sort((a, b) => b.value - a.value);
  const hasDimensions = dimEntries.length > 0;
  const topStrengths = dimEntries.slice(0, 2);
  // A dimension already at 100% has nothing left to nurture.
  const nurtureAreas = dimEntries
    .slice(-2)
    .reverse()
    .filter((dim) => Math.round(dim.value) < 100);
  return (
    <View style={styles.container}>
      <StatusBar style={t.isDark ? "light" : "dark"} />
      <LinearGradient
        colors={[C.bgTop, C.bgMid, C.bgBottom]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.3, y: 1 }}
        style={styles.container}
      >
        <MeterBackdrop />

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
              <MeterGauge
                score={score}
                scoreText={String(score)}
                caption="out of 100"
                color={info.color}
                size={gaugeSize}
              />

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
                  highlight={false}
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
                  <MeterInsight summary={meter.summary} />
                </GlassCard>
              </Animated.View>
            ) : null}

            {/* Strengths and areas to nurture */}
            {dimEntries.length >= 4 ? (
              <View style={{ flexDirection: "row", gap: t.spacing.sm + 2 }}>
                <DimensionTile
                  title="Your strengths"
                  icon="checkmark-circle"
                  color={C.good}
                  items={topStrengths}
                  delay={140}
                />
                {nurtureAreas.length > 0 ? (
                  <DimensionTile
                    title="To nurture"
                    icon="leaf"
                    color={C.warn}
                    items={nurtureAreas}
                    delay={200}
                  />
                ) : null}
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
                <MeterRadar
                  size={radarSize}
                  axes={dimEntries.map((dim) => ({ key: dim.key, ...dim.meta }))}
                  series={[
                    {
                      name: "You",
                      color: C.you,
                      values: dimEntries.map((dim) => dim.value),
                    },
                  ]}
                />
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
          </ScrollView>
        )}
      </LinearGradient>
    </View>
  );
}
