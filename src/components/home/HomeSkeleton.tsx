import { View } from "react-native";

import { PhotoCardSkeleton } from "@/components/ui/CardSkeleton";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAppTheme } from "@/theme/useAppTheme";
import {
  MATCH_ACTION_HEIGHT,
  MATCH_CARD_PADDING,
  MATCH_PHOTO_RATIO,
} from "./MatchCard";

/** Same shapes in the same places as the loaded page, so nothing jumps. */
export function HomeSkeleton() {
  const { colors, spacing, scale, ms, radii, width } = useAppTheme();
  const column = (width - spacing.lg * 2 - spacing.md) / 2;
  const inner = radii.xl - MATCH_CARD_PADDING;

  return (
    <View
      accessible
      accessibilityLabel="Loading your home feed"
      accessibilityRole="progressbar"
      style={{ gap: spacing.xl }}
    >
      {/* Banner */}
      <View
        style={{
          height: scale(252),
          justifyContent: "center",
          gap: spacing.md,
          paddingHorizontal: spacing.lg,
          backgroundColor: colors.accentSoft,
        }}
      >
        <Skeleton width="28%" height={ms(12)} style={{ backgroundColor: colors.card }} />
        <Skeleton width="55%" height={ms(24)} style={{ backgroundColor: colors.card }} />
        <Skeleton width="42%" height={ms(24)} style={{ backgroundColor: colors.card }} />
        <Skeleton
          width={ms(130)}
          height={ms(38)}
          radius={radii.pill}
          style={{ backgroundColor: colors.card }}
        />
      </View>

      {/* Welcome card */}
      <View
        style={{
          marginHorizontal: spacing.lg,
          padding: spacing.lg,
          gap: spacing.md,
          borderRadius: radii.xl,
          backgroundColor: colors.primarySoft,
        }}
      >
        <Skeleton
          width={ms(54)}
          height={ms(54)}
          radius={ms(27)}
          style={{ backgroundColor: colors.card }}
        />
        <Skeleton width="30%" height={ms(12)} style={{ backgroundColor: colors.card }} />
        <Skeleton width="45%" height={ms(22)} style={{ backgroundColor: colors.card }} />
        <Skeleton width="52%" height={ms(28)} style={{ backgroundColor: colors.card }} />
        <Skeleton
          height={ms(72)}
          radius={radii.lg}
          style={{ backgroundColor: colors.card }}
        />
      </View>

      {/* Matches */}
      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md }}>
        <Skeleton width="45%" height={ms(20)} />
        <View style={{ flexDirection: "row", gap: spacing.md }}>
          {[0, 1].map((key) => (
            <View
              key={key}
              style={{
                width: column,
                gap: MATCH_CARD_PADDING,
                padding: MATCH_CARD_PADDING,
                borderRadius: radii.xl,
                borderWidth: 1,
                borderColor: colors.cardBorder,
                backgroundColor: colors.card,
              }}
            >
              <PhotoCardSkeleton
                width={column - MATCH_CARD_PADDING * 2 - 2}
                height={Math.round(column * MATCH_PHOTO_RATIO)}
                radius={inner}
              />
              <Skeleton height={ms(MATCH_ACTION_HEIGHT)} radius={inner} />
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}
