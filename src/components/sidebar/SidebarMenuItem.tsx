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

/** One row in the drawer: soft icon tile, label, badge and chevron. */
export function SidebarMenuItem({ item, active, onPress }: Props) {
  const { colors, spacing, radii, ms } = useAppTheme();

  return (
    <SidebarPressable
      accessibilityRole="button"
      accessibilityLabel={item.badge ? `${item.label}, ${item.badge}` : item.label}
      accessibilityHint={item.description}
      accessibilityState={{ selected: active }}
      onPress={() => {
        selectionHaptic();
        onPress();
      }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        minHeight: ms(52),
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radii.md,
        backgroundColor: active ? colors.primary + '14' : 'transparent',
      }}
      pressedStyle={{ backgroundColor: colors.primary + '10' }}
    >
      {/* Icon tile */}
      <View
        style={{
          width: ms(36),
          height: ms(36),
          borderRadius: radii.md,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: active ? colors.primary : colors.primarySoft,
        }}
      >
        <Ionicons
          name={item.icon}
          size={ms(18)}
          color={active ? '#FFFFFF' : colors.primary}
        />
      </View>

      <View style={{ flex: 1 }}>
        <AppText
          variant="bodyMedium"
          color={active ? 'primary' : 'text'}
          numberOfLines={1}
        >
          {item.label}
        </AppText>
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