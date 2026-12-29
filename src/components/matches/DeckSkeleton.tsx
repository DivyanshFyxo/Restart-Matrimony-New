import { View } from "react-native";

import { Skeleton } from "@/components/ui/Skeleton";
import { useAppTheme } from "@/theme/useAppTheme";
import { CARD_PEEK } from "./SwipeCard";

/** The card deck while it loads: two cards waiting behind, one in front. */
export function DeckSkeleton() {
  const { colors, spacing, radii, ms, isDark } = useAppTheme();
  const bar = { backgroundColor: isDark ? "#463A5A" : "#DEDEDE" };
  const card = {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    borderRadius: radii.xxl,
  } as const;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Finding people for you"
      style={{ flex: 1 }}
    >
      {[2, 1].map((depth) => (
        <View
          key={depth}
          style={[
            card,
            {
              top: -CARD_PEEK * depth,
              left: spacing.md * depth,
              right: spacing.md * depth,
              backgroundColor: isDark ? colors.card : "#F7F7F7",
              borderWidth: 1,
              borderColor: colors.cardBorder,
            },
          ]}
        />
      ))}
      <View
        style={[
          card,
          {
            justifyContent: "flex-end",
            gap: spacing.md,
            padding: spacing.lg,
            backgroundColor: colors.skeleton,
          },
        ]}
      >
        <Skeleton width="62%" height={ms(28)} radius={ms(10)} style={bar} />
        <Skeleton width="38%" height={ms(14)} radius={ms(7)} style={bar} />
        <Skeleton width="30%" height={ms(14)} radius={ms(7)} style={bar} />
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.md,
            marginTop: spacing.sm,
          }}
        >
          <Skeleton width={ms(58)} height={ms(58)} radius={ms(29)} style={bar} />
          <View style={{ flex: 1 }}>
            <Skeleton height={ms(48)} radius={ms(24)} style={bar} />
          </View>
          <Skeleton width={ms(58)} height={ms(58)} radius={ms(29)} style={bar} />
        </View>
      </View>
    </View>
  );
}
