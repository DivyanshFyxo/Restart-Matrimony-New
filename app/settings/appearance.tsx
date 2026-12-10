import { useState } from 'react';
import { Pressable, View } from 'react-native';

import {
  SettingsRow,
  SettingsScreen,
  SettingsSection,
} from '@/components/sidebar/screens';
import { AppText } from '@/components/ui';
import { useAppTheme } from '@/theme/useAppTheme';
import { useThemeMode } from '@/theme/ThemeProvider';

const LANGUAGES = [
  'English',
  'Spanish',
  'Mandarin Chinese',
  'Hindi',
  'Arabic',
  'Bengali',
  'Portuguese',
  'Russian',
  'Japanese',
  'German',
  'French',
  'Urdu',
  'Swahili',
  'Korean',
  'Turkish',
  'Italian',
];

export default function AppearanceScreen() {
  const { colors, spacing, radii } = useAppTheme();
  const { themeMode, setThemeMode } = useThemeMode();

  const [language, setLanguage] = useState('English');
  const [showLanguages, setShowLanguages] = useState(false);

  return (
    <SettingsScreen
      title="App Appearance"
      subtitle="Make the app feel yours"
      menuId="appearance"
    >
      {/* Theme picker — pill segmented control */}
      <SettingsSection title="Theme">
        <View
          style={{
            flexDirection: 'row',
            gap: spacing.sm,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
          }}
        >
          {(['light', 'dark', 'system'] as const).map((option) => {
            const active = themeMode === option;
            const label = option === 'system' ? 'System' : option.charAt(0).toUpperCase() + option.slice(1);
            const icon = option === 'light' ? '☀️ ' : option === 'dark' ? '🌙 ' : '📱 ';
            return (
              <Pressable
                key={option}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
                onPress={() => setThemeMode(option)}
                style={({ pressed }) => ({
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: spacing.xs,
                  paddingVertical: spacing.sm,
                  paddingHorizontal: spacing.md,
                  borderRadius: radii.lg,
                  backgroundColor: active ? colors.primary : colors.surface,
                  borderWidth: 1.5,
                  borderColor: active ? colors.primary : colors.cardBorder,
                  opacity: pressed ? 0.75 : 1,
                })}
              >
                <AppText
                  variant="bodyMedium"
                  style={{ color: active ? '#FFF' : colors.text }}
                >
                  {icon}{label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </SettingsSection>

      {/* Language picker */}
      <SettingsSection title="App Language">
        <SettingsRow
          icon="globe-outline"
          iconBg="#5AC8FA"
          label="App Language"
          value={`${language} (UTC)`}
          onPress={() => setShowLanguages((prev) => !prev)}
        />
        {showLanguages
          ? LANGUAGES.map((item) => (
              <SettingsRow
                key={item}
                label={item}
                selected={language === item}
                onSelect={() => {
                  setLanguage(item);
                  setShowLanguages(false);
                }}
              />
            ))
          : null}
      </SettingsSection>
    </SettingsScreen>
  );
}