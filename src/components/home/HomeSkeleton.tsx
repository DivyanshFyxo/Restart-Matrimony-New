import { View } from 'react-native';

import { Skeleton } from '@/components/ui/Skeleton';
import { useAppTheme } from '@/theme/useAppTheme';

/** Layout-matched placeholder for the first load (no spinner jump). */
export function HomeSkeleton() {
  const { spacing, scale, radii, width } = useAppTheme();
  const column = (width - spacing.lg * 2 - spacing.md) / 2;

  return (
    <View accessibilityLabel="Loading your home feed" accessibilityRole="progressbar">
      <Skeleton height={scale(196)} radius={0} />
      <View style={{ padding: spacing.lg, gap: spacing.lg }}>
        <Skeleton height={scale(110)} radius={radii.lg} />
        <Skeleton height={scale(170)} radius={radii.lg} />
        <Skeleton height={scale(200)} radius={radii.sm} />
        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <Skeleton width={column} height={scale(230)} />
          <Skeleton width={column} height={scale(230)} />
        </View>
      </View>
    </View>
  );
}
