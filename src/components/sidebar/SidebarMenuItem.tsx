import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { useAppTheme } from '@/theme/useAppTheme';
import { selectionHaptic } from '@/utils/haptic';

import { SidebarPressable } from './SidebarPressable';
import type { SidebarMenuItemConfig as MenuItem } from './menu';

type Props = {
  item: MenuItem;
  active: boolean;
  onPress: () => void;
};

/** One row in the drawer: soft icon tile, label, short description, chevron. */
export function SidebarMenuItem({ item, active, onPress }: Props) {
  const { colors, spacing, radii, ms } = useAppTheme();

  return (
    <SidebarPressable
      accessibilityRole="button"
      accessibilityLabel={item.label}
      accessibilityState={{ selected: active }}
      onPress={() => {
        selectionHaptic();
        onPress();
      }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        minHeight: ms(60),
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radii.lg,
        backgroundColor: active ? colors.primary + '14' : 'transparent',
      }}
      pressedStyle={{ backgroundColor: colors.primary + '10' }}
    >
      {/* Icon tile */}
      <View
        style={{
          width: ms(40),
          height: ms(40),
          borderRadius: ms(14),
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: active ? colors.primary : colors.primarySoft,
        }}
      >
        <Ionicons
          name={item.icon}
          size={ms(20)}
          color={active ? '#FFFFFF' : colors.primary}
        />
      </View>

      {/* Label + description */}
      <View style={{ flex: 1, gap: 2 }}>
        <AppText
          variant="bodyMedium"
          color={active ? 'primary' : 'text'}
          numberOfLines={1}
        >
          {item.label}
        </AppText>
        {item.description ? (
          <AppText variant="caption" color="textMuted" numberOfLines={1}>
            {item.description}
          </AppText>
        ) : null}
      </View>

      {/* Badge */}
      {item.badge ? (
        <View
          style={{
            paddingHorizontal: spacing.sm,
            paddingVertical: 3,
            borderRadius: radii.pill,
            backgroundColor:
              item.badgeTone === 'danger' ? colors.danger + '1A' : colors.primarySoft,
          }}
        >
          <AppText
            variant="caption"
            color={item.badgeTone === 'danger' ? 'danger' : 'primary'}
          >
            {item.badge}
          </AppText>
        </View>
      ) : null}

      <Ionicons
        name="chevron-forward"
        size={ms(16)}
        color={active ? colors.primary : colors.textMuted}
      />
    </SidebarPressable>
  );
}