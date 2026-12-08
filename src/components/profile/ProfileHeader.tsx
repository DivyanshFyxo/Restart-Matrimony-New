import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Logo } from '@/components/brand/Logo';
import { IconButton } from '@/components/ui/IconButton';
import { AppText } from '@/components/ui/AppText';
import { useAppTheme } from '@/theme/useAppTheme';

type ProfileHeaderProps = { onMenuPress?: () => void };

export function ProfileHeader({ onMenuPress }: ProfileHeaderProps) {
  const { colors, spacing, ms } = useAppTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        paddingTop: insets.top + spacing.xs,
        paddingBottom: spacing.sm,
        paddingHorizontal: spacing.lg,
        backgroundColor: colors.background,
        flexDirection: 'row',
        alignItems: 'center',
      }}
    >
      <Logo size={ms(34)} />
      <AppText variant="h2" style={{ flex: 1, textAlign: 'center' }}>
        Profile
      </AppText>
      <IconButton
        icon="menu"
        accessibilityLabel="Open menu"
        tone="ghost"
        size={34}
        onPress={onMenuPress}
      />
    </View>
  );
}
