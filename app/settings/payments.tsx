
import { PressableOpacity } from '@/components/ui/PressableOpacity';

import { SettingsRow, SettingsScreen, SettingsSection } from '@/components/sidebar/screens';
import { AppText } from '@/components/ui/AppText';
import { useAuthStore } from '@/store/authStore';
import { useAppTheme } from '@/theme/useAppTheme';
import { comingSoon } from '@/utils/notify';

const SAVED_METHODS = [
  {
    key: 'upi',
    label: 'UPI',
    description: '9876543210',
    icon: 'phone-portrait-outline',
    iconBg: '#5856D6',
    action: 'Change',
  },
  {
    key: 'googlepay',
    label: 'Google Pay',
    description: 'andreaainsley@gmail.com',
    icon: 'logo-google',
    iconBg: '#FF2D55',
  },
  {
    key: 'applepay',
    label: 'Apple Pay',
    description: 'andreaainsley@gmail.com',
    icon: 'logo-apple',
    iconBg: '#1C1C1E',
  },
  {
    key: 'mastercard',
    label: 'Mastercard',
    description: '•••• 4821',
    icon: 'card-outline',
    iconBg: '#FF9500',
  },
  {
    key: 'visa',
    label: 'Visa',
    description: '•••• 1547',
    icon: 'card-outline',
    iconBg: '#1A56DB',
  },
  {
    key: 'amex',
    label: 'American Express',
    description: '•••• 1092',
    icon: 'card-outline',
    iconBg: '#30B0C7',
  },
] as const;

/** Payment methods list; wire each row to billing APIs when available. */
export default function PaymentsScreen() {
  const { colors, spacing, radii } = useAppTheme();
  const email = useAuthStore((state) => state.user?.email);

  return (
    <SettingsScreen title="Payment Methods" subtitle="Manage how you pay" menuId="payments">
      <SettingsSection title="Billing contact">
        <SettingsRow
          icon="mail-outline"
          iconBg="#34C759"
          label="Billing email"
          description={email ?? 'Add your billing email'}
          value="Change"
          onPress={() => comingSoon('Change billing email')}
        />
      </SettingsSection>

      <SettingsSection title="Saved methods" caption="Cards & wallets available at checkout">
        {SAVED_METHODS.map((method) => (
          <SettingsRow
            key={method.key}
            icon={method.icon}
            iconBg={method.iconBg}
            label={method.label}
            description={method.description}
            value={'action' in method ? method.action : undefined}
            onPress={() => comingSoon(method.label)}
          />
        ))}
      </SettingsSection>

      {/* Add payment CTA */}
      <PressableOpacity
        accessibilityRole="button"
        accessibilityLabel="Add new payment method"
        onPress={() => comingSoon('Add New Payment')}
        pressedOpacity={0.7}
        style={{
          borderRadius: radii.xl,
          borderWidth: 1.5,
          borderColor: colors.primary,
          backgroundColor: colors.primarySoft,
          paddingVertical: spacing.md,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <AppText variant="bodyMedium" color="primary">
          + Add New Payment
        </AppText>
      </PressableOpacity>
    </SettingsScreen>
  );
}
