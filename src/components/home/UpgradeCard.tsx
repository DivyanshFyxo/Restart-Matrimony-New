import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { PressableScale } from '@/components/ui/PressableScale';
import { palette } from '@/theme/colors';
import { useAppTheme } from '@/theme/useAppTheme';

type UpgradeCardProps = { onPress: () => void };

/** Shown to free-plan users. */
export function UpgradeCard({ onPress }: UpgradeCardProps) {
  const { colors, spacing, radii, ms } = useAppTheme();
  const badge = ms(44);

  return (
    <PressableScale onPress={onPress} haptic accessibilityRole="button" accessibilityLabel="Upgrade plan now">
      <LinearGradient
        colors={[palette.primary, palette.primaryPressed]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          borderRadius: radii.lg,
          padding: spacing.lg,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
        }}
      >
        <View
          style={{
            width: badge,
            height: badge,
            borderRadius: badge / 2,
            backgroundColor: colors.textInverse,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="trophy" size={badge * 0.46} color="#F5B400" />
        </View>
        <View style={{ flex: 1, gap: spacing.xxs }}>
          <AppText variant="h3" color="textInverse">
            Upgrade Plan Now!
          </AppText>
          <AppText variant="caption" color="textInverse" style={{ opacity: 0.9 }}>
            Enjoy all the benefits and explore more possibilities
          </AppText>
        </View>
        <Ionicons name="chevron-forward" size={ms(20)} color={colors.textInverse} />
      </LinearGradient>
    </PressableScale>
  );
}
