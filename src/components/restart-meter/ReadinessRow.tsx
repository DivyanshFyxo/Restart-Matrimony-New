import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { View } from "react-native";

import { AppIcon } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { PressableOpacity } from "@/components/ui/PressableOpacity";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";
import { dimensionMeta } from "./dimensions";
import { MeterBar } from "./MeterBar";
import { useMeterColors } from "./palette";

/** One area of your own score. Tap to read what it is about. */
export function ReadinessRow({
  dimensionKey,
  value,
  divider,
}: {
  dimensionKey: string;
  value: number;
  divider: boolean;
}) {
  const { spacing, radii, ms } = useAppTheme();
  const C = useMeterColors();
  const { label, icon, about } = dimensionMeta(dimensionKey);
  const [open, setOpen] = useState(false);
  const percent = Math.round(Math.max(0, Math.min(100, value)));

  return (
    <PressableOpacity
      onPress={() => {
        selectionHaptic();
        setOpen((v) => !v);
      }}
      disabled={!about}
      pressedOpacity={0.7}
      accessibilityRole={about ? "button" : "text"}
      accessibilityState={{ expanded: open }}
      accessibilityLabel={`${label}, ${percent} percent`}
      style={{
        flexDirection: "row",
        gap: spacing.md,
        paddingTop: divider ? spacing.md : 0,
        borderTopWidth: divider ? 1 : 0,
        borderTopColor: C.cardBorder,
      }}
    >
      <View
        style={{
          width: ms(44),
          height: ms(44),
          alignItems: "center",
          justifyContent: "center",
          borderRadius: radii.md,
          backgroundColor: C.careSoft,
        }}
      >
        <AppIcon name={icon} size={ms(25)} />
      </View>
      <View style={{ flex: 1, gap: spacing.xs }}>
        <View
          style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs }}
        >
          <AppText variant="bodyMedium" style={{ flex: 1 }}>
            {label}
          </AppText>
          <AppText variant="bodyMedium">{percent}%</AppText>
          {about ? (
            <Ionicons
              name={open ? "chevron-up" : "chevron-down"}
              size={ms(15)}
              color={C.textMuted}
            />
          ) : null}
        </View>
        <MeterBar value={percent} />
        {open && about ? (
          <AppText
            variant="caption"
            style={{ color: C.textSecondary, paddingTop: spacing.xs }}
          >
            {about}
          </AppText>
        ) : null}
      </View>
    </PressableOpacity>
  );
}
