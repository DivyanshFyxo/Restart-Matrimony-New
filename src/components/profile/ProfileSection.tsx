import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import type { IconName } from '@/components/ui/IconButton';
import { useAppTheme } from '@/theme/useAppTheme';

type ProfileSectionProps = {
  title: string;
  icon: IconName;
  /** Accent colour used for the icon tile. */
  tone: string;
  action?: ReactNode;
  children: ReactNode;
};

/** Card shell shared by every profile section: tinted icon, title, optional action. */
export function ProfileSection({ title, icon, tone, action, children }: ProfileSectionProps) {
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
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: ms(8), flex: 1 }}>
          <View
            style={{
              width: ms(30),
              height: ms(30),
              borderRadius: ms(10),
              backgroundColor: tone + '18',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name={icon} size={ms(15)} color={tone} />
          </View>
          <AppText
            accessibilityRole="header"
            style={{ fontFamily: 'Poppins_600SemiBold', fontSize: ms(14.5), color: colors.text }}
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
