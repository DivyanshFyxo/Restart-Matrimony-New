import { router } from 'expo-router';

import { SIDEBAR_MENU_GROUPS, SIDEBAR_SHORTCUTS } from '@/components/sidebar';
import { SettingsRow, SettingsScreen, SettingsSection } from '@/components/sidebar/screens';

/** Landing screen reached from "Settings" links; mirrors the drawer structure. */
export default function SettingsHomeScreen() {
  return (
    <SettingsScreen title="Settings" subtitle="Everything in one place">
      {[...SIDEBAR_MENU_GROUPS, { id: 'lists', title: 'Your lists', items: SIDEBAR_SHORTCUTS }].map((group) => (
        <SettingsSection key={group.id} title={group.title}>
          {group.items.map((item) => (
            <SettingsRow
              key={item.id}
              icon={item.icon}
              label={item.label}
              description={item.description}
              badge={item.badge}
              badgeTone={item.badgeTone}
              onPress={() => router.push(item.href)}
            />
          ))}
        </SettingsSection>
      ))}

      <SettingsSection title="Your profile">
        <SettingsRow
          icon="person-outline"
          iconBg="#8944FF"
          label="Account details"
          description="Switch account or sign out"
          onPress={() => router.push('/settings/account')}
        />
      </SettingsSection>
    </SettingsScreen>
  );
}
