import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { View } from "react-native";

import type { CompatibilityDimension } from "@/api/aiChat";
import { AppIcon } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { PressableOpacity } from "@/components/ui/PressableOpacity";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";
import { dimensionMeta } from "./dimensions";
import { MeterBar } from "./MeterBar";
import { useMeterColors } from "./palette";

const points = (value: number) => {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
};

type CompatibilityRowProps = {
  dimensionKey: string;
  dimension: CompatibilityDimension;
  partnerName: string;
  defaultExpanded: boolean;
  divider: boolean;
};

/** One compared dimension. Tap to read the notes about it. */
export function CompatibilityRow({
  dimensionKey,
  dimension,
  partnerName,
  defaultExpanded,
  divider,
}: CompatibilityRowProps) {
  const { spacing, ms, fs } = useAppTheme();
  const C = useMeterColors();
  const meta = dimensionMeta(dimensionKey);
  const score = Math.max(0, Math.min(100, dimension.compatibilityScore ?? 0));
  const growthAreas = dimension.growthAreas ?? [];
  const considerations = dimension.considerations ?? [];
  const hasNotes = growthAreas.length + considerations.length > 0;
  const [expanded, setExpanded] = useState(defaultExpanded && hasNotes);

  const note = (text: string, key: string, lead?: string) => (
    <AppText
      key={key}
      style={{
        fontSize: fs(13),
        lineHeight: fs(13) * 1.55,
        color: C.textSecondary,
      }}
    >
      {lead ? (
        <AppText
          style={{
            fontFamily: "Poppins_500Medium",
            fontSize: fs(13),
            color: C.textPrimary,
          }}
        >
          {lead}{" "}
        </AppText>
      ) : null}
      {text}
    </AppText>
  );

  return (
    <PressableOpacity
      onPress={() => {
        selectionHaptic();
        setExpanded((value) => !value);
      }}
      disabled={!hasNotes}
      pressedOpacity={0.7}
      accessibilityRole={hasNotes ? "button" : "text"}
      accessibilityState={{ expanded }}
      accessibilityLabel={`${meta.label}, ${points(score)} percent. You ${points(dimension.userAScore)}, ${partnerName} ${points(dimension.userBScore)}, out of ${dimension.weight}.`}
      style={{
        flexDirection: "row",
        gap: spacing.md,
        paddingTop: divider ? spacing.md : 0,
        borderTopWidth: divider ? 1 : 0,
        borderTopColor: C.cardBorder,
      }}
    >
      <AppIcon name={meta.icon} size={ms(26)} />
      <View style={{ flex: 1, gap: spacing.xs }}>
        <View
          style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}
        >
          <AppText variant="bodyMedium" style={{ flex: 1 }}>
            {meta.label}
          </AppText>
          <AppText variant="bodyMedium">{points(score)}%</AppText>
          {hasNotes ? (
            <Ionicons
              name={expanded ? "chevron-up" : "chevron-down"}
              size={ms(15)}
              color={C.textMuted}
            />
          ) : null}
        </View>
        <MeterBar value={score} />
        <AppText style={{ fontSize: fs(12), color: C.textMuted }}>
          You {points(dimension.userAScore)} · {partnerName}{" "}
          {points(dimension.userBScore)} · out of {dimension.weight}
        </AppText>
        {expanded ? (
          <View style={{ gap: spacing.sm, paddingTop: spacing.xs }}>
            {growthAreas.map((text, i) =>
              note(text, `growth-${i}`, "Room to grow:"),
            )}
            {considerations.map((text, i) => note(text, `note-${i}`))}
          </View>
        ) : null}
      </View>
    </PressableOpacity>
  );
}
