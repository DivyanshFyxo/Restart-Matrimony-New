import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { SettingsRow, SettingsScreen, SettingsSection } from '@/components/sidebar/screens';
import { AppText } from '@/components/ui/AppText';
import { useAppTheme } from '@/theme/useAppTheme';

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

/** Theme and language preferences — preview only; system theme applied at runtime. */
export default function AppearanceScreen() {
  const { colors, spacing, radii } = useAppTheme();

  const [theme, setTheme] = useState<'Light' | 'Dark'>('Light');
  const [language, setLanguage] = useState('English');
  const [showLanguages, setShowLanguages] = useState(false);

  return (
    <SettingsScreen
      title="App Appearance"
      subtitle="Make the app feel yours"
      menuId="appearance"
    >
      {/* Theme picker — pill segmented control */}
      <SettingsSection title="Theme" caption="Preview only — system theme is used for now">
        <View
          style={{
            flexDirection: 'row',
            gap: spacing.sm,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
          }}
        >
          {(['Light', 'Dark'] as const).map((option) => {
            const active = theme === option;
            return (
              <Pressable
                key={option}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
                onPress={() => setTheme(option)}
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
                  {option === 'Light' ? '☀️ ' : '🌙 '}{option}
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
