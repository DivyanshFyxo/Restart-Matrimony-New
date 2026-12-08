import { useState } from 'react';

import { SettingsRow, SettingsScreen, SettingsSection } from '@/components/sidebar/screens';
import { comingSoon } from '@/utils/notify';

const SIGN_IN_METHODS = [
  {
    key: 'biometric',
    label: 'Biometric ID',
    description: 'Use your fingerprint to unlock',
    icon: 'finger-print-outline',
    iconBg: '#5856D6',
  },
  {
    key: 'faceId',
    label: 'Face ID',
    description: 'Unlock with a glance',
    icon: 'camera-outline',
    iconBg: '#FF9500',
  },
  {
    key: 'smsAuthenticator',
    label: 'SMS Authenticator',
    description: 'One-time codes by text',
    icon: 'chatbubble-ellipses-outline',
    iconBg: '#34C759',
  },
  {
    key: 'googleAuthenticator',
    label: 'Google Authenticator',
    description: 'One-time codes from your app',
    icon: 'key-outline',
    iconBg: '#FF2D55',
  },
] as const;

/** Sign-in method toggles plus account management actions. */
export default function SecurityScreen() {
  const [methods, setMethods] = useState<Record<string, boolean>>({
    biometric: false,
    faceId: true,
    smsAuthenticator: false,
    googleAuthenticator: false,
  });

  return (
    <SettingsScreen
      title="Accounts & Security"
      subtitle="Keep your account safe"
      menuId="security"
    >
      <SettingsSection title="Sign-in methods" caption="Pick how you unlock the app">
        {SIGN_IN_METHODS.map((row) => (
          <SettingsRow
            key={row.key}
            icon={row.icon}
            iconBg={row.iconBg}
            label={row.label}
            description={row.description}
            toggle={methods[row.key] ?? false}
            onToggle={() =>
              setMethods((prev) => ({ ...prev, [row.key]: !prev[row.key] }))
            }
          />
        ))}
      </SettingsSection>

      <SettingsSection title="Devices">
        <SettingsRow
          icon="phone-portrait-outline"
          iconBg="#5AC8FA"
          label="Device Management"
          description="Review where you are signed in"
          value="2 devices"
          onPress={() => comingSoon('Device Management')}
        />
      </SettingsSection>

      <SettingsSection title="Account">
        <SettingsRow
          icon="person-outline"
          iconBg="#8944FF"
          label="Manage your account"
          description="Manage the account on all devices"
          onPress={() => comingSoon('Manage your account')}
        />
        <SettingsRow
          icon="pause-circle-outline"
          label="Deactivate Account"
          description="Temporarily disable your account"
          danger
          onPress={() => comingSoon('Deactivate Account')}
        />
        <SettingsRow
          icon="trash-outline"
          label="Delete Account"
          description="Permanently remove your account and data"
          danger
          onPress={() => comingSoon('Delete Account')}
        />
      </SettingsSection>
    </SettingsScreen>
  );
}
