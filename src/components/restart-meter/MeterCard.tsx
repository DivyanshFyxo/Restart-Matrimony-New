import type { ReactNode } from "react";
import { View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/useAppTheme";
import { useMeterColors } from "./palette";

/** Plain card with an optional title, used for every block of the meter. */
export function MeterCard({
  title,
  hint,
  children,
}: {
  title?: string;
  hint?: string;
  children: ReactNode;
}) {
  const { spacing, radii, fs } = useAppTheme();
  const C = useMeterColors();
  return (
    <View
      style={{
        gap: spacing.md,
        padding: spacing.lg,
        borderRadius: radii.xl,
        borderWidth: 1,
        borderColor: C.cardBorder,
        backgroundColor: C.card,
      }}
    >
      {title ? (
        <View>
          <AppText
            accessibilityRole="header"
            style={{
              fontFamily: "Poppins_600SemiBold",
              fontSize: fs(16),
              color: C.textPrimary,
            }}
          >
            {title}
          </AppText>
          {hint ? (
            <AppText style={{ fontSize: fs(12), color: C.textMuted }}>
              {hint}
            </AppText>
          ) : null}
        </View>
      ) : null}
      {children}
    </View>
  );
}
