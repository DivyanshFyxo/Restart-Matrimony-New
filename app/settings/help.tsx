import { SettingsRow, SettingsScreen, SettingsSection } from '@/components/sidebar/screens';
import { comingSoon } from '@/utils/notify';

const GENERAL = [
  { key: 'faq', label: 'FAQ', icon: 'help-circle-outline', iconBg: '#FF9500' },
  { key: 'contact', label: 'Contact Support', icon: 'mail-outline', iconBg: '#5856D6' },
  { key: 'privacy', label: 'Privacy Policy', icon: 'document-text-outline', iconBg: '#5AC8FA' },
  { key: 'terms', label: 'Terms of Service', icon: 'newspaper-outline', iconBg: '#30B0C7' },
] as const;

const COMPANY = [
  { key: 'partner', label: 'Partner', icon: 'heart-outline', iconBg: '#FF2D55' },
  { key: 'jobs', label: 'Job Vacancy', icon: 'briefcase-outline', iconBg: '#34C759' },
  { key: 'accessibility', label: 'Accessibility', icon: 'accessibility-outline', iconBg: '#8944FF' },
  { key: 'feedback', label: 'Feedback', icon: 'chatbubble-ellipses-outline', iconBg: '#FF9500' },
  { key: 'about', label: 'About us', icon: 'information-circle-outline', iconBg: '#007AFF' },
  { key: 'rate', label: 'Rate us', icon: 'star-outline', iconBg: '#FFCC00' },
  { key: 'website', label: 'Visit Our Website', icon: 'globe-outline', iconBg: '#30B0C7' },
  { key: 'social', label: 'Follow us on Social Media', icon: 'people-outline', iconBg: '#5856D6' },
] as const;

export default function HelpScreen() {
  return (
    <SettingsScreen title="Help & Support" subtitle="We are here to help" menuId="help">
      <SettingsSection title="Resources">
        {GENERAL.map((item) => (
          <SettingsRow
            key={item.key}
            icon={item.icon}
            iconBg={item.iconBg}
            label={item.label}
            onPress={() => comingSoon(item.label)}
          />
        ))}
      </SettingsSection>

      <SettingsSection title="Company">
        {COMPANY.map((item) => (
          <SettingsRow
            key={item.key}
            icon={item.icon}
            iconBg={item.iconBg}
            label={item.label}
            onPress={() => comingSoon(item.label)}
          />
        ))}
      </SettingsSection>
    </SettingsScreen>
  );
}
