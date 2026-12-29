import type { ReactNode } from 'react';
import { View } from 'react-native';

import { AppIcon, type AppIconName } from '@/components/ui/AppIcon';
import { AppText } from '@/components/ui/AppText';
import { useAppTheme } from '@/theme/useAppTheme';

type ProfileSectionProps = {
  title: string;
  icon: AppIconName;
  action?: ReactNode;
  children: ReactNode;
};

/** Card shell shared by every profile section: icon, title, optional action. */
export function ProfileSection({ title, icon, action, children }: ProfileSectionProps) {
  const { colors, spacing, radii, ms, shadows } = useAppTheme();

  return (
    <View
      style={[
        {
          backgroundColor: colors.card,
          borderRadius: radii.lg,
          borderWidth: 1,
          borderColor: colors.cardBorder,
          padding: spacing.md,
          gap: spacing.md,
        },
        shadows.sm,
      ]}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: spacing.sm,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: ms(10), flex: 1 }}>
          <AppIcon name={icon} size={ms(26)} />
          <AppText
            accessibilityRole="header"
            style={{ fontFamily: 'Poppins_600SemiBold', fontSize: ms(16), color: colors.text }}
          >
            {title}
          </AppText>
        </View>
        {action}
      </View>
      {children}
    </View>
  );
}
