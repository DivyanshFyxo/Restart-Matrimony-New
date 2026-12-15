import Ionicons from "@expo/vector-icons/Ionicons";
import { View } from "react-native";
import { PressableOpacity } from "@/components/ui/PressableOpacity";

import { AppText } from "@/components/ui/AppText";
import type { IconName } from "@/components/ui/IconButton";
import { useAppTheme } from "@/theme/useAppTheme";
import type { ProfileNote, ProfileRow } from "@/utils/profileView";

type Props = {
  title: string;
  icon: IconName;
  rows: ProfileRow[];
  notes?: ProfileNote[];
  onEdit?: () => void;
};

/** Titled card listing label/value rows, with an optional edit button. */
export function ProfileSectionCard({
  title,
  icon,
  rows,
  notes = [],
  onEdit,
}: Props) {
  const { colors, spacing, radii, ms } = useAppTheme();

  return (
    <View
      style={{
        backgroundColor: colors.card,
        borderRadius: radii.xl,
        borderWidth: 1,
        borderColor: colors.cardBorder,
        overflow: "hidden",
      }}
    >
      {/* Header */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.sm,
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.md,
          paddingBottom: spacing.sm,
        }}
      >
        <View
          style={{
            width: ms(32),
            height: ms(32),
            borderRadius: radii.md,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: colors.primarySoft,
          }}
        >
          <Ionicons name={icon} size={ms(17)} color={colors.primary} />
        </View>

        <AppText
          variant="bodyMedium"
          accessibilityRole="header"
          numberOfLines={1}
          style={{ flex: 1 }}
        >
          {title}
        </AppText>

        {onEdit ? (
          <PressableOpacity
            onPress={onEdit}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={`Edit ${title}`}
            pressedOpacity={0.6}
          >
            <View
              style={{
                width: ms(32),
                height: ms(32),
                borderRadius: ms(16),
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.cardBorder,
              }}
            >
              <Ionicons name="pencil" size={ms(14)} color={colors.primary} />
            </View>
          </PressableOpacity>
        ) : null}
      </View>

      {/* Rows */}
      {rows.map((item, index) => (
        <View
          key={item.label}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.md,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.sm,
            borderTopWidth: index === 0 ? 0 : 1,
            borderTopColor: colors.cardBorder,
          }}
        >
          <Ionicons name={item.icon} size={ms(18)} color={colors.textMuted} />
          <View style={{ flex: 1, gap: 1 }}>
            <AppText variant="caption" color="textMuted">
              {item.label}
            </AppText>
            <AppText variant="bodyMedium">{item.value}</AppText>
          </View>
        </View>
      ))}

      {/* Long text blocks */}
      {notes.map((note) => (
        <View
          key={note.label}
          style={{
            gap: 2,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
            borderTopWidth: 1,
            borderTopColor: colors.cardBorder,
          }}
        >
          <AppText variant="caption" color="textMuted">
            {note.label}
          </AppText>
          <AppText variant="body">{note.value}</AppText>
        </View>
      ))}
    </View>
  );
}
