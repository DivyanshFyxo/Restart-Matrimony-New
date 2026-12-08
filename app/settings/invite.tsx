import { Pressable, View } from 'react-native';

import { SettingsRow, SettingsScreen, SettingsSection } from '@/components/sidebar/screens';
import { AppText } from '@/components/ui/AppText';
import { useAppTheme } from '@/theme/useAppTheme';
import { comingSoon } from '@/utils/notify';

export default function InviteScreen() {
  const { colors, spacing, radii, ms } = useAppTheme();

  return (
    <SettingsScreen
      title="Invite Your Friends"
      subtitle="Share & earn rewards"
      menuId="invite"
    >
      {/* Referral code hero */}
      <View
        style={{
          backgroundColor: colors.accentSoft,
          borderRadius: radii.xl,
          borderWidth: 1,
          borderColor: colors.accent + '30',
          padding: spacing.lg,
          alignItems: 'center',
          gap: spacing.sm,
        }}
      >
        <AppText style={{ fontSize: ms(32) }}>🎁</AppText>
        <AppText variant="h2" align="center">
          Your Referral Code
        </AppText>
        <AppText variant="caption" color="textMuted" align="center">
          Friends get a free month when they sign up with your code
        </AppText>

        {/* Code pill */}
        <View
          style={{
            backgroundColor: colors.card,
            borderRadius: radii.lg,
            borderWidth: 1.5,
            borderColor: colors.accent,
            borderStyle: 'dashed',
            paddingHorizontal: spacing.xxl,
            paddingVertical: spacing.md,
          }}
        >
          <AppText variant="h1" color="accent" align="center" style={{ letterSpacing: 4 }}>
            RESTART25
          </AppText>
        </View>

        {/* Share button */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Share invite link"
          onPress={() => comingSoon('Share invite')}
          style={({ pressed }) => ({
            backgroundColor: colors.accent,
            borderRadius: radii.lg,
            paddingHorizontal: spacing.xxl,
            paddingVertical: spacing.md,
            marginTop: spacing.xs,
            opacity: pressed ? 0.8 : 1,
          })}
        >
          <AppText variant="bodyMedium" style={{ color: '#FFF' }}>
            Share Invite Link
          </AppText>
        </Pressable>
      </View>

      <SettingsSection title="Rewards earned">
        <SettingsRow
          icon="people-outline"
          iconBg="#30B0C7"
          label="Friends joined"
          value="0"
        />
        <SettingsRow
          icon="star-outline"
          iconBg="#FFCC00"
          label="Credits earned"
          value="0"
        />
      </SettingsSection>
    </SettingsScreen>
  );
}
