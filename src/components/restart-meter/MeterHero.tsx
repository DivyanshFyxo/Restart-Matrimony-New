import { useState, type ReactNode } from "react";
import { Pressable, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";
import { HeartPieces } from "./HeartPieces";
import { MeterJourney } from "./MeterJourney";
import { useMeterColors } from "./palette";
import type { ReadinessLevel } from "./readiness";

/** Colored top of the meter: the heart, the score and what it means. */
export function MeterHero({
  score,
  scoreText,
  suffix,
  label,
  desc,
  heartWidth,
  level,
  aside,
  children,
}: {
  score: number;
  /** Big number for two people; one person gets the journey line instead. */
  scoreText?: string;
  suffix?: string;
  label: string;
  desc: string;
  heartWidth: number;
  /** Readiness level; leave out when two people are compared. */
  level?: ReadinessLevel;
  /** Drawn over the heart, e.g. the two photos. */
  aside?: ReactNode;
  children?: ReactNode;
}) {
  const { spacing, radii, fs } = useAppTheme();
  const C = useMeterColors();
  const [replay, setReplay] = useState(0);

  return (
    <View
      style={{
        alignItems: "center",
        gap: spacing.md,
        marginTop: -spacing.lg,
        marginHorizontal: -spacing.lg,
        paddingHorizontal: spacing.xl,
        paddingTop: spacing.md,
        paddingBottom: spacing.xl,
        borderBottomLeftRadius: radii.xxl,
        borderBottomRightRadius: radii.xxl,
        backgroundColor: C.hero,
      }}
    >
      <Pressable
        accessible={false}
        onPress={() => {
          selectionHaptic();
          setReplay((value) => value + 1);
        }}
      >
        <HeartPieces
          score={score}
          width={heartWidth}
          emptyColor={C.heroEmpty}
          replay={replay}
        />
        {aside}
      </Pressable>

      {scoreText ? (
      <View
        accessible
        accessibilityLabel={`${scoreText} ${suffix}`}
        style={{ flexDirection: "row", alignItems: "baseline" }}
      >
        <AppText
          maxFontSizeMultiplier={1.1}
          style={{
            fontFamily: "Poppins_700Bold",
            fontSize: fs(60),
            lineHeight: Math.round(fs(60) * 1.2),
            letterSpacing: -2,
            color: C.textPrimary,
            fontVariant: ["tabular-nums"],
          }}
        >
          {scoreText}
        </AppText>
        <AppText variant="lead" style={{ color: C.textSecondary, marginLeft: 4 }}>
          {suffix}
        </AppText>
      </View>
      ) : null}

      <View style={{ alignItems: "center", gap: spacing.xs }}>
        <AppText variant="h2"
          align="center"
          accessibilityRole="header"
          style={{ color: level ? C.textPrimary : C.goodText }}
        >
          {label}
        </AppText>
        <AppText align="center" style={{ color: C.textSecondary }}>
          {desc}
        </AppText>
      </View>

      {level ? (
        <MeterJourney
          score={score}
          level={level}
          replay={replay}
          colors={{
            fill: C.accent,
            track: C.heroEmpty,
            bubble: C.bubble,
            bubbleText: "#fff",
            text: C.textPrimary,
            textMuted: C.textSecondary,
          }}
        />
      ) : null}
      {children}
    </View>
  );
}
