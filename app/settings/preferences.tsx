import { useState } from 'react';

import type { IconName } from '@/components/ui/IconButton';
import { SettingsRow, SettingsScreen, SettingsSection } from '@/components/sidebar/screens';

type NotifItem = {
  key: string;
  label: string;
  description: string;
  icon: IconName;
  iconBg: string;
};

const NOTIFICATIONS: NotifItem[] = [
  {
    key: 'general',
    label: 'General Notifications',
    description: 'Master toggle for all notifications',
    icon: 'notifications-outline',
    iconBg: '#FF9500',
  },
  {
    key: 'securityAlerts',
    label: 'Security Alerts',
    description: 'Unusual sign-in attempts & changes',
    icon: 'shield-outline',
    iconBg: '#FF2D55',
  },
  {
    key: 'progressUpdates',
    label: 'Progress Updates',
    description: 'Profile completion & milestones',
    icon: 'trending-up-outline',
    iconBg: '#34C759',
  },
  {
    key: 'subscriptionReminders',
    label: 'Subscription Reminders',
    description: 'Renewal & billing alerts',
    icon: 'notifications-circle-outline',
    iconBg: '#5856D6',
  },
  {
    key: 'communityActivity',
    label: 'Community Forum Activity',
    description: 'Replies, likes & mentions',
    icon: 'people-outline',
    iconBg: '#5AC8FA',
  },
  {
    key: 'surveyFeedback',
    label: 'Survey & Feedback Requests',
    description: 'Help us improve the app',
    icon: 'document-text-outline',
    iconBg: '#30B0C7',
  },
  {
    key: 'importantAnnouncements',
    label: 'Important Announcements',
    description: 'App updates & new features',
    icon: 'megaphone-outline',
    iconBg: '#8944FF',
  },
  {
    key: 'appTips',
    label: 'App Tips & Tutorials',
    description: 'Get the most out of the app',
    icon: 'bulb-outline',
    iconBg: '#FFCC00',
  },
];

/** Notification preference toggles. */
export default function PreferencesScreen() {
  const [preferences, setPreferences] = useState<Record<string, boolean>>({
    general: true,
    securityAlerts: true,
    progressUpdates: true,
    subscriptionReminders: false,
    communityActivity: true,
    surveyFeedback: false,
    importantAnnouncements: true,
    appTips: false,
  });

  const toggle = (key: string) =>
    setPreferences((prev) => ({ ...prev, [key]: !prev[key] }));

  return (
    <SettingsScreen
      title="Preferences"
      subtitle="Choose what you hear about"
      menuId="preferences"
    >
      <SettingsSection title="Notifications" caption="Tune the alerts you receive">
        {NOTIFICATIONS.map((row) => (
          <SettingsRow
            key={row.key}
            icon={row.icon}
            iconBg={row.iconBg}
            label={row.label}
            description={row.description}
            toggle={preferences[row.key] ?? false}
            onToggle={() => toggle(row.key)}
          />
        ))}
      </SettingsSection>
    </SettingsScreen>
  );
}
