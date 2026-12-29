import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';

import { AppIcon } from '@/components/ui/AppIcon';
import { AppText } from '@/components/ui/AppText';
import { PressableOpacity } from '@/components/ui/PressableOpacity';
import { useAppTheme } from '@/theme/useAppTheme';

type UpgradeCardProps = { onPress: () => void };

/** Shown to free-plan users. */
export function UpgradeCard({ onPress }: UpgradeCardProps) {
  const { colors, spacing, radii, ms, isDark } = useAppTheme();

  return (
    <PressableOpacity
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Go premium"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        padding: spacing.lg,
        borderRadius: radii.xl,
        backgroundColor: isDark ? colors.card : '#2E1F3F',
      }}
    >
      <AppIcon name="crown" size={ms(44)} color="#FFD36B" accent="#FD595C" />
      <View style={{ flex: 1 }}>
        <AppText variant="h3" color="textInverse">
          Go premium
        </AppText>
        <AppText variant="caption" color="textInverse">
          Unlimited swipes and chats, with no ads.
        </AppText>
      </View>
      <Ionicons name="chevron-forward" size={ms(20)} color={colors.textInverse} />
    </PressableOpacity>
  );
}
