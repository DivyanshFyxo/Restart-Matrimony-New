import Ionicons from "@expo/vector-icons/Ionicons";
import type { ReactNode } from "react";
import { View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import type { IconName } from "@/components/ui/IconButton";
import { useAppTheme } from "@/theme/useAppTheme";

type FormCardProps = {
  title: string;
  icon: IconName;
  children: ReactNode;
};

/** Card that keeps related fields of a profile section together. */
export function FormCard({ title, icon, children }: FormCardProps) {
  const { colors, spacing, radii, ms } = useAppTheme();
  return (
    <View
      style={{
        gap: spacing.lg,
        padding: spacing.lg,
        borderRadius: radii.xl,
        borderWidth: 1,
        borderColor: colors.cardBorder,
        backgroundColor: colors.card,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
        <Ionicons name={icon} size={ms(18)} color={colors.primary} />
        <AppText variant="lead" accessibilityRole="header">
          {title}
        </AppText>
      </View>
      {children}
    </View>
  );
}
