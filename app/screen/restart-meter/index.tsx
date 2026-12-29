import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useMemo, type ReactNode } from "react";
import {
  RefreshControl,
  ScrollView,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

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
  CompatibilityRow,
  dimensionMeta,
  MeterCard,
  MeterHero,
  MeterInsight,
  MeterMessage,
  MeterRadar,
  MIN_RADAR_AXES,
  ReadinessRow,
  readinessOf,
  useMeterColors,
} from "@/components/restart-meter";
import { AppIcon, type AppIconName } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { PressableOpacity } from "@/components/ui/PressableOpacity";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";
import { profileImageSource } from "@/utils/image";
import { openDiscover } from "@/utils/navigation";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));

function formatScore(value: number): string {
  const rounded = Math.round(value * 10) / 10;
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

function matchText(score: number): string {
  if (score >= 85)
    return "You line up well on values, lifestyle and what you want next.";
  if (score >= 65)
    return "Plenty in common, with a few areas worth exploring together.";
  if (score >= 45)
    return "Some common ground, and some real differences to talk through.";
  return "You see several things differently. Take your time getting to know each other.";
}

// ─── Pieces ───────────────────────────────────────────────────────────────────

function LoadingState() {
  const { spacing, radii, ms } = useAppTheme();
  return (
    <View style={{ padding: spacing.lg, gap: spacing.lg }}>
      <Skeleton width="100%" height={ms(400)} radius={radii.xl} />
      <Skeleton width="100%" height={ms(130)} radius={radii.lg} />
      <Skeleton width="100%" height={ms(260)} radius={radii.lg} />
    </View>
  );
}

type NamedScore = {
  key: string;
  label: string;
  icon: AppIconName;
  value: number;
};

/** Two tiles side by side: what is strong, and what needs care. */
function TwoLists({
  left,
  right,
}: {
  left: { title: string; items: NamedScore[] };
  right: { title: string; items: NamedScore[] };
}) {
  const { spacing, radii, ms } = useAppTheme();
  const C = useMeterColors();
  const tiles = [
    { ...left, color: C.goodText, soft: C.goodSoft },
    { ...right, color: C.careText, soft: C.careSoft },
  ].filter((tile) => tile.items.length > 0);
  return (
    <View style={{ flexDirection: "row", gap: spacing.md }}>
      {tiles.map((tile) => (
        <View
          key={tile.title}
          style={{
            flex: 1,
            gap: spacing.md,
            padding: spacing.lg,
            borderRadius: radii.xl,
            backgroundColor: tile.soft,
          }}
        >
          <AppText variant="label" style={{ color: tile.color }}>
            {tile.title}
          </AppText>
          {tile.items.map((item) => (
            <View key={item.key} style={{ gap: spacing.xs }}>
              <AppIcon
                name={item.icon}
                size={ms(26)}
                accent={tile.color}
              />
              <View>
                <AppText variant="bodyMedium">{item.label}</AppText>
                <AppText variant="caption" style={{ color: C.textSecondary }}>
                  {formatScore(item.value)}%
                </AppText>
              </View>
            </View>
          ))}
        </View>
      ))}
    </View>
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
  const { spacing, ms, isDark, colors } = useAppTheme();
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
    // After the assessment, come back to the meter instead of the home tab.
    router.push({
      pathname: "/screen/ai-chatbot",
      params: {
        returnTo: "restart-meter",
        ...(targetUserId ? { userId: targetUserId } : {}),
        ...(targetUserId && targetUserName ? { userName: targetUserName } : {}),
        ...(targetUserId && targetUserPhoto
          ? { userPhoto: targetUserPhoto }
          : {}),
      },
    });
  }, [targetUserId, targetUserName, targetUserPhoto]);

  const heartWidth = Math.min(width * 0.56, 260);
  const radarSize = Math.min(width - spacing.lg * 4, 300);

  const compat = compatibilityQuery.data;
  const breakdown = useMemo(
    () => Object.entries(compat?.dimensionalBreakdown ?? {}),
    [compat?.dimensionalBreakdown],
  );
  const { best, weakest } = useMemo(() => {
    if (breakdown.length < 2) return { best: null, weakest: null };
    const sorted = [...breakdown]
      .map(([key, dim]) => ({
        key,
        ...dimensionMeta(key),
        value: dim.compatibilityScore ?? 0,
      }))
      .sort((a, b) => b.value - a.value);
    return {
      best: sorted[0] ?? null,
      weakest: sorted[sorted.length - 1] ?? null,
    };
  }, [breakdown]);

  const renderScroll = (
    children: ReactNode,
    refreshing: boolean,
    onRefresh: () => void,
    bottomInset: boolean,
  ) => (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{
        padding: spacing.lg,
        gap: spacing.md,
        paddingBottom: spacing.xl + (bottomInset ? insets.bottom : 0),
      }}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={C.textMuted}
        />
      }
    >
      {children}
    </ScrollView>
  );

  // ── Compatibility mode ──────────────────────────────────────────────────────
  const renderCompatibility = () => {
    const displayName = targetUserName || "this member";
    const partnerName = targetUserName.split(" ")[0] || "Match";

    // The score can't be computed until the signed-in user finishes their
    // questionnaire. Show the assessment CTA instead of a load error.
    const assessmentMissing =
      !assessmentDone &&
      selfMeterQuery.isError &&
      isAssessmentMissingError(selfMeterQuery.error);
    const waitingForAssessmentCheck =
      compatibilityQuery.isError && selfMeterQuery.isPending;

    if (compatibilityQuery.isPending || waitingForAssessmentCheck)
      return <LoadingState />;
    if (compatibilityQuery.isError || !compat) {
      return assessmentMissing ? (
        <MeterMessage
          title="Fill in your assessment first"
          body={`Answer a few questions with Restart AI to see how well you and ${displayName} fit.`}
          actionLabel={hasProgress ? "Continue assessment" : "Start assessment"}
          onAction={goToChatbot}
          secondaryLabel="Keep swiping"
          onSecondary={goBack}
        />
      ) : (
        <MeterMessage
          title="Couldn't load the score"
          body="Check your connection and try again, or go back and keep swiping."
          actionLabel="Try again"
          onAction={() => void compatibilityQuery.refetch()}
          secondaryLabel="Keep swiping"
          onSecondary={goBack}
        />
      );
    }

    const overall = clamp(compat.overallScore ?? 0, 0, 100);
    const calculatedAt = formatCalculatedAt(compat.calculatedAt);
    const hasNotes = breakdown.some(
      ([, dim]) => dim.growthAreas?.length || dim.considerations?.length,
    );
    const avatar = ms(72);
    const avatarStyle = {
      width: avatar,
      height: avatar,
      borderRadius: avatar / 2,
      backgroundColor: C.skeleton,
      borderWidth: 3,
    };

    return (
      <>
        {renderScroll(
          <>
            <MeterHero
              score={overall}
              scoreText={formatScore(overall)}
              suffix="% compatible"
              label={compat.compatibilityTier || "Compatibility score"}
              desc={matchText(overall)}
              heartWidth={heartWidth}
              aside={
                <View
                  style={{
                    position: "absolute",
                    left: -ms(22),
                    right: -ms(22),
                    bottom: 0,
                    flexDirection: "row",
                    justifyContent: "space-between",
                  }}
                >
                  <Image
                    source={profileImageSource(
                      myProfile?.profilePhoto,
                      myProfile?.gender,
                    )}
                    style={[avatarStyle, { borderColor: C.you }]}
                    contentFit="cover"
                  />
                  <Image
                    source={profileImageSource(targetUserPhoto)}
                    style={[avatarStyle, { borderColor: C.them }]}
                    contentFit="cover"
                  />
                </View>
              }
            >
              <PressableOpacity
                onPress={() =>
                  router.push({
                    pathname: "/screen/profile/[id]",
                    params: { id: targetUserId },
                  })
                }
                accessibilityRole="button"
                accessibilityLabel={`View ${displayName}'s profile`}
                style={{
                  alignSelf: "center",
                  paddingVertical: spacing.sm,
                  paddingHorizontal: spacing.lg,
                  borderRadius: 999,
                  backgroundColor: C.card,
                }}
              >
                <AppText variant="label" numberOfLines={1}>
                  View {partnerName === "Match" ? "their" : `${partnerName}\u2019s`}{" "}
                  profile
                </AppText>
              </PressableOpacity>
            </MeterHero>

            {best && weakest ? (
              <TwoLists
                left={{ title: "Strongest", items: [best] }}
                right={{ title: "Worth talking about", items: [weakest] }}
              />
            ) : null}

            {breakdown.length >= MIN_RADAR_AXES ? (
              <MeterCard title="Where you overlap">
                <MeterRadar
                  size={radarSize}
                  axes={breakdown.map(([key]) => ({
                    key,
                    ...dimensionMeta(key),
                  }))}
                  series={[
                    {
                      name: "You",
                      color: C.you,
                      values: breakdown.map(([, d]) =>
                        toPercent(d.userAScore, d.weight),
                      ),
                    },
                    {
                      name: partnerName,
                      color: C.them,
                      values: breakdown.map(([, d]) =>
                        toPercent(d.userBScore, d.weight),
                      ),
                    },
                  ]}
                />
              </MeterCard>
            ) : null}

            {breakdown.length > 0 ? (
              <MeterCard
                title="Area by area"
                hint={hasNotes ? "Tap a row to read more" : undefined}
              >
                {breakdown.map(([key, dim], index) => (
                  <CompatibilityRow
                    key={key}
                    dimensionKey={key}
                    dimension={dim}
                    partnerName={partnerName}
                    defaultExpanded={weakest?.key === key}
                    divider={index > 0}
                  />
                ))}
              </MeterCard>
            ) : null}

            {calculatedAt ? (
              <AppText variant="caption" color="textMuted" align="center">
                Calculated {calculatedAt}
              </AppText>
            ) : null}
          </>,
          compatibilityQuery.isRefetching,
          () => void compatibilityQuery.refetch(),
          false,
        )}
        <View
          style={{
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.md,
            paddingBottom: Math.max(insets.bottom, spacing.md),
            borderTopWidth: 1,
            borderTopColor: C.cardBorder,
            backgroundColor: C.card,
          }}
        >
          <Button title="Continue swiping" shape="pill" onPress={goBack} />
        </View>
      </>
    );
  };

  // ── Self readiness mode ─────────────────────────────────────────────────────
  const renderReadiness = () => {
    const meter = selfMeterQuery.data;
    if (selfMeterQuery.isLoading) return <LoadingState />;
    if (!meter?.assessmentCompleted || typeof meter.score !== "number") {
      return assessmentDone ? (
        <MeterMessage
          title="Couldn't load your score"
          body="Your assessment is saved. Check your connection and try again."
          actionLabel="Try again"
          onAction={() => void selfMeterQuery.refetch()}
          secondaryLabel="Go back"
          onSecondary={goBack}
        />
      ) : (
        <MeterMessage
          title="Find out how ready you are"
          body={
            hasProgress
              ? `You've answered ${answered}${totalQuestions ? ` of ${totalQuestions}` : ""} questions. Finish the assessment to see your score.`
              : "Answer a short set of questions with Restart AI. It takes a few minutes and shows how ready you are for a new chapter."
          }
          actionLabel={hasProgress ? "Continue assessment" : "Start assessment"}
          onAction={goToChatbot}
        />
      );
    }

    const score = clamp(Math.round(meter.score), 0, 100);
    const readiness = readinessOf(score, meter.level);
    const dimensions = Object.entries(meter.breakdown ?? {})
      .map(([key, value]) => ({
        key,
        value: typeof value === "number" ? value : 0,
        ...dimensionMeta(key),
      }))
      .sort((a, b) => b.value - a.value);

    return renderScroll(
      <>
        <MeterHero
          score={score}
          label={readiness.title}
          desc={readiness.desc}
          heartWidth={heartWidth}
          level={readiness.id}
        />

        {dimensions.length >= 4 ? (
          <TwoLists
            left={{ title: "Your strengths", items: dimensions.slice(0, 2) }}
            right={{
              title: "Room to grow",
              // A dimension already at 100% has nothing left to work on.
              items: dimensions
                .slice(-2)
                .reverse()
                .filter((dim) => Math.round(dim.value) < 100),
            }}
          />
        ) : null}

        {dimensions.length > 0 ? (
          <MeterCard
            title="Your score, area by area"
            hint="Tap an area to see what it covers"
          >
            {dimensions.map((dim, index) => (
              <ReadinessRow
                key={dim.key}
                dimensionKey={dim.key}
                value={dim.value}
                divider={index > 0}
              />
            ))}
          </MeterCard>
        ) : null}

        {meter.summary ? (
          <MeterCard title="What your answers say">
            <MeterInsight summary={meter.summary} />
          </MeterCard>
        ) : null}

        <View style={{ gap: spacing.sm, paddingTop: spacing.xs }}>
          <Button title="Meet people" shape="pill" onPress={openDiscover} />
          <Button
            title="Retake the assessment"
            variant="surface"
            shape="pill"
            onPress={goToChatbot}
          />
        </View>

        <AppText variant="caption" color="textMuted" align="center">
          Based on the questions you answered with Restart AI.
        </AppText>
      </>,
      selfMeterQuery.isRefetching,
      () => void selfMeterQuery.refetch(),
      true,
    );
  };

  // The header takes the hero's color only while there is a score below it.
  const showsScore = isCompatibilityMode
    ? Boolean(compat) && !compatibilityQuery.isError
    : Boolean(selfMeterQuery.data?.assessmentCompleted) &&
      typeof selfMeterQuery.data?.score === "number";

  return (
    <View style={{ flex: 1, backgroundColor: C.background }}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.sm,
          paddingTop: insets.top + spacing.sm,
          paddingHorizontal: spacing.md,
          paddingBottom: spacing.md,
          // Overlap by a pixel so no hairline shows above the hero.
          marginBottom: -1,
          zIndex: 1,
          backgroundColor: showsScore ? C.hero : colors.background,
        }}
      >
        <IconButton
          icon="chevron-back"
          accessibilityLabel={
            isCompatibilityMode ? "Back to continue swiping" : "Go back"
          }
          onPress={goBack}
        />
        <AppText variant="h3" accessibilityRole="header">
          Restart Meter
        </AppText>
      </View>
      {isCompatibilityMode ? renderCompatibility() : renderReadiness()}
    </View>
  );
}
