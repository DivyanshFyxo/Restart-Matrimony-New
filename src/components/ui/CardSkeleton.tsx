import { View } from "react-native";

import { useAppTheme } from "@/theme/useAppTheme";
import { Skeleton } from "./Skeleton";

type PhotoCardSkeletonProps = {
  width: number;
  height: number;
  radius?: number;
};

/** Placeholder for a photo card with a name and one more line at the bottom. */
export function PhotoCardSkeleton({
  width,
  height,
  radius,
}: PhotoCardSkeletonProps) {
  const { colors, spacing, radii, ms, isDark } = useAppTheme();
  const bar = { backgroundColor: isDark ? "#463A5A" : "#DEDEDE" };
  return (
    <View
      style={{
        width,
        height,
        justifyContent: "flex-end",
        gap: spacing.sm,
        padding: spacing.md,
        borderRadius: radius ?? radii.lg,
        backgroundColor: colors.skeleton,
      }}
    >
      <Skeleton width="70%" height={ms(14)} radius={ms(7)} style={bar} />
      <Skeleton width="45%" height={ms(10)} radius={ms(5)} style={bar} />
    </View>
  );
}

/** A grid of photo card placeholders, for the list screens. */
export function PhotoGridSkeleton({
  cardWidth,
  cardHeight,
  gap,
  radius,
  count = 6,
}: {
  cardWidth: number;
  cardHeight: number;
  gap: number;
  radius?: number;
  count?: number;
}) {
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading profiles"
      style={{ flexDirection: "row", flexWrap: "wrap", gap }}
    >
      {Array.from({ length: count }, (_, index) => (
        <PhotoCardSkeleton
          key={index}
          width={cardWidth}
          height={cardHeight}
          radius={radius}
        />
      ))}
    </View>
  );
}
