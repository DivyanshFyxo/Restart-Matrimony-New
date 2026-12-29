import { View } from 'react-native';

import { AppIcon } from '@/components/ui/AppIcon';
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
        minHeight: ms(60),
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
          width: ms(42),
          height: ms(42),
          borderRadius: radii.md,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: active ? colors.primary : colors.primarySoft,
        }}
      >
        <AppIcon
          name={item.art}
          size={ms(24)}
          color={active ? '#FFFFFF' : undefined}
          accent={active ? '#FFFFFF' : undefined}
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

      <AppIcon name="chevron" size={ms(18)} color={active ? colors.primary : colors.textMuted} />
    </SidebarPressable>
  );
}