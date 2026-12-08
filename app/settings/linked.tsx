import { useState } from 'react';

import { SettingsRow, SettingsScreen, SettingsSection } from '@/components/sidebar/screens';
import { comingSoon } from '@/utils/notify';

type Provider = {
  key: string;
  label: string;
  icon: 'logo-google' | 'logo-apple' | 'logo-facebook' | 'logo-twitter';
  iconBg: string;
  initiallyConnected: boolean;
};

const PROVIDERS: Provider[] = [
  {
    key: 'google',
    label: 'Google',
    icon: 'logo-google',
    iconBg: '#FF2D55',
    initiallyConnected: true,
  },
  {
    key: 'apple',
    label: 'Apple',
    icon: 'logo-apple',
    iconBg: '#1C1C1E',
    initiallyConnected: true,
  },
  {
    key: 'facebook',
    label: 'Facebook',
    icon: 'logo-facebook',
    iconBg: '#1877F2',
    initiallyConnected: false,
  },
  {
    key: 'twitter',
    label: 'Twitter',
    icon: 'logo-twitter',
    iconBg: '#1DA1F2',
    initiallyConnected: false,
  },
];

/** Linked social accounts; Google & Apple shown as already connected. */
export default function LinkedAccountsScreen() {
  const [connected, setConnected] = useState<Record<string, boolean>>(
    Object.fromEntries(PROVIDERS.map((p) => [p.key, p.initiallyConnected])),
  );

  return (
    <SettingsScreen
      title="Linked Accounts"
      subtitle="Connect your social profiles"
      menuId="linked"
    >
      <SettingsSection
        title="Connected profiles"
        caption="Use a linked account to sign in faster"
      >
        {PROVIDERS.map((provider) => {
          const isConnected = connected[provider.key];
          return (
            <SettingsRow
              key={provider.key}
              icon={provider.icon}
              iconBg={provider.iconBg}
              label={provider.label}
              value={isConnected ? 'Connected' : 'Connect'}
              valueColor={isConnected ? '#007AFF' : undefined}
              onPress={() => {
                if (isConnected) {
                  comingSoon(`Manage ${provider.label}`);
                } else {
                  setConnected((prev) => ({ ...prev, [provider.key]: true }));
                }
              }}
            />
          );
        })}
      </SettingsSection>
    </SettingsScreen>
  );
}
