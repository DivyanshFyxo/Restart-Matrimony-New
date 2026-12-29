import { View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { useAppTheme } from "@/theme/useAppTheme";
import { HeartPieces } from "./HeartPieces";
import { useMeterColors } from "./palette";

type MeterMessageProps = {
  title: string;
  body: string;
  actionLabel: string;
  onAction: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
};

/** Full-screen message with one main action: not assessed yet, or an error. */
export function MeterMessage({
  title,
  body,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
}: MeterMessageProps) {
  const { spacing, ms, insets } = useAppTheme();
  const C = useMeterColors();
  return (
    <View
      style={{
        flex: 1,
        paddingHorizontal: spacing.xl,
        paddingBottom: insets.bottom + spacing.lg,
      }}
    >
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          gap: spacing.sm,
        }}
      >
        <HeartPieces score={45} width={ms(170)} emptyColor={C.careSoft} />
        <AppText
          variant="h2"
          align="center"
          accessibilityRole="header"
          style={{ marginTop: spacing.md }}
        >
          {title}
        </AppText>
        <AppText color="textMuted" align="center" style={{ maxWidth: ms(320) }}>
          {body}
        </AppText>
      </View>
      <View style={{ gap: spacing.sm }}>
        <Button title={actionLabel} shape="pill" onPress={onAction} />
        {secondaryLabel && onSecondary ? (
          <Button
            title={secondaryLabel}
            variant="surface"
            shape="pill"
            onPress={onSecondary}
          />
        ) : null}
      </View>
    </View>
  );
}
