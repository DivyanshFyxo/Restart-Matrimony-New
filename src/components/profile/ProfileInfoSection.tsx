import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';
import { PressableOpacity } from '@/components/ui/PressableOpacity';

import { AppText } from '@/components/ui/AppText';
import type { UserProfile } from '@/components/profile/profile.types';
import { useAppTheme } from '@/theme/useAppTheme';

type ProfileInfoSectionProps = {
  profile: UserProfile;
  onEditPress?: () => void;
};

function StatItem({ icon, label }: { icon: string; label: string }) {
  const { colors, spacing, ms } = useAppTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
      <Ionicons name={icon as never} size={ms(16)} color={colors.textMuted} />
      <AppText variant="bodyMedium" color="textMuted">
        {label}
      </AppText>
    </View>
  );
}

function VerticalDivider() {
  const { colors } = useAppTheme();
  return (
    <View
      style={{
        width: 1,
        height: 18,
        backgroundColor: colors.border,
        alignSelf: 'center',
      }}
    />
  );
}

export function ProfileInfoSection({ profile, onEditPress }: ProfileInfoSectionProps) {
  const { colors, spacing, radii } = useAppTheme();

  return (
    <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.lg, gap: spacing.md }}>
      {/* Name + Edit */}
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.sm }}>
        <View style={{ flex: 1 }}>
          <AppText variant="h1" style={{ fontWeight: '700' }}>
            {profile.name}
          </AppText>
          <AppText variant="caption" color="textMuted" style={{ marginTop: spacing.xxs }}>
            {profile.dob}
          </AppText>
        </View>
        <PressableOpacity
          onPress={onEditPress}
          accessibilityLabel="Edit profile"
          pressedOpacity={0.7}
          style={{
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.sm,
            borderRadius: radii.pill,
            borderWidth: 1.5,
            borderColor: colors.border,
            marginTop: spacing.xxs,
          }}
        >
          <AppText variant="captionMedium" color="textMuted">
            Edit profile
          </AppText>
        </PressableOpacity>
      </View>

      {/* Stats rows */}
      {profile.stats.map((row, ri) => (
        <View key={ri} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, flexWrap: 'wrap' }}>
          {row.map((stat, si) => (
            <View key={si} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              {si > 0 && <VerticalDivider />}
              <StatItem icon={stat.icon} label={stat.label} />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}
