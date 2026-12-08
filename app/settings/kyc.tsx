import { View } from 'react-native';

import { SettingsRow, SettingsScreen, SettingsSection } from '@/components/sidebar/screens';
import { AppText } from '@/components/ui/AppText';
import { useAppTheme } from '@/theme/useAppTheme';
import { comingSoon } from '@/utils/notify';

const STEPS = [
  {
    key: 'personal',
    label: 'Personal details',
    description: 'Name, date of birth and address',
    icon: 'person-outline',
    iconBg: '#5856D6',
    status: 'Done' as const,
  },
  {
    key: 'govId',
    label: 'Government ID',
    description: 'Aadhaar, passport or driving licence',
    icon: 'card-outline',
    iconBg: '#FF9500',
    status: 'Pending' as const,
  },
  {
    key: 'photo',
    label: 'Photo verification',
    description: 'A quick selfie to match your ID',
    icon: 'camera-outline',
    iconBg: '#30B0C7',
    status: 'Pending' as const,
  },
] as const;

export default function KycScreen() {
  const { colors, spacing, radii, ms } = useAppTheme();

  return (
    <SettingsScreen
      title="KYC Verification"
      subtitle="Complete your identity check"
      menuId="kyc"
    >
      {/* Status banner */}
      <View
        style={{
          backgroundColor: colors.danger + '12',
          borderRadius: radii.xl,
          borderWidth: 1,
          borderColor: colors.danger + '30',
          padding: spacing.lg,
          gap: spacing.sm,
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <View
          style={{
            width: ms(44),
            height: ms(44),
            borderRadius: radii.pill,
            backgroundColor: colors.danger + '20',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <AppText style={{ fontSize: ms(22) }}>🛡️</AppText>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="bodyMedium">Verification pending</AppText>
          <AppText variant="caption" color="textMuted">
            2 steps remaining to unlock all features
          </AppText>
        </View>
        <View
          style={{
            paddingHorizontal: spacing.sm,
            paddingVertical: 3,
            borderRadius: radii.pill,
            backgroundColor: colors.danger + '20',
          }}
        >
          <AppText variant="caption" color="danger">
            Pending
          </AppText>
        </View>
      </View>

      <SettingsSection title="Verification steps">
        {STEPS.map((step) => (
          <SettingsRow
            key={step.key}
            icon={step.icon}
            iconBg={step.status === 'Done' ? '#34C759' : step.iconBg}
            label={step.label}
            description={step.description}
            value={step.status}
            onPress={() => comingSoon(step.label)}
          />
        ))}
      </SettingsSection>

      <SettingsSection title="Get started">
        <SettingsRow
          icon="checkmark-circle-outline"
          iconBg="#007AFF"
          label="Continue verification"
          description="We will guide you through the remaining steps"
          value="Start"
          onPress={() => comingSoon('Continue verification')}
        />
      </SettingsSection>
    </SettingsScreen>
  );
}
