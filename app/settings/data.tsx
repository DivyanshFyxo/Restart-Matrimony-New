import { SettingsRow, SettingsScreen, SettingsSection } from '@/components/sidebar/screens';
import { comingSoon } from '@/utils/notify';

export default function DataScreen() {
  return (
    <SettingsScreen title="Data & Analytics" subtitle="Your data, your control" menuId="data">
      <SettingsSection>
        <SettingsRow
          icon="stats-chart-outline"
          iconBg="#5856D6"
          label="Data Usage"
          description="Control how your data is used for analytics. Customise your preferences."
          onPress={() => comingSoon('Data Usage')}
        />
        <SettingsRow
          icon="eye-outline"
          iconBg="#30B0C7"
          label="Ad Preferences"
          description="Manage ad personalisation settings. Tailor your ad experience."
          onPress={() => comingSoon('Ad Preferences')}
        />
        <SettingsRow
          icon="download-outline"
          iconBg="#34C759"
          label="Download My Data"
          description="Request a copy of your data. Your information, your control."
          onPress={() => comingSoon('Download My Data')}
        />
      </SettingsSection>
    </SettingsScreen>
  );
}
