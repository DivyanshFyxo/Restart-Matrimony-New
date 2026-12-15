import Ionicons from '@expo/vector-icons/Ionicons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { View } from 'react-native';
import { PressableOpacity } from '@/components/ui/PressableOpacity';
import { useEffect } from 'react';

import type { IconName } from '@/components/ui/IconButton';
import { AppText } from '@/components/ui/AppText';
import { useAppTheme } from '@/theme/useAppTheme';
import { selectionHaptic } from '@/utils/haptic';

type Props = {
  label: string;
  description?: string;
  icon?: IconName;
  /** Optional hex colour for the icon container background. */
  iconBg?: string;
  value?: string;
  /** Override the value text colour with an explicit hex. */
  valueColor?: string;
  badge?: string;
  badgeTone?: 'primary' | 'danger';
  danger?: boolean;
  selected?: boolean;
  /** Pass a boolean to render an animated toggle; pair it with `onToggle`. */
  toggle?: boolean;
  onToggle?: () => void;
  onSelect?: () => void;
  onPress?: () => void;
};

function Toggle({ on }: { on: boolean }) {
  const { colors, ms } = useAppTheme();

  const offset = useSharedValue(on ? 1 : 0);

  useEffect(() => {
    offset.set(withTiming(on ? 1 : 0, { duration: 200 }));
  }, [on, offset]);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: offset.get() * ms(16) }],
  }));

  return (
    <View
      style={{
        width: ms(44),
        height: ms(26),
        borderRadius: 999,
        paddingHorizontal: ms(3),
        paddingVertical: ms(3),
        backgroundColor: on ? colors.primary : colors.border,
        justifyContent: 'center',
      }}
    >
      <Animated.View
        style={[
          {
            width: ms(20),
            height: ms(20),
            borderRadius: 999,
            backgroundColor: '#FFF',
            shadowColor: '#000',
            shadowOpacity: 0.18,
            shadowRadius: 4,
            shadowOffset: { width: 0, height: 1 },
            elevation: 2,
          },
          thumbStyle,
        ]}
      />
    </View>
  );
}

/** Reusable settings list row: toggle, radio, badge, value or chevron. */
export function SettingsRow({
  label,
  description,
  icon,
  iconBg,
  value,
  valueColor,
  badge,
  badgeTone,
  danger = false,
  selected = false,
  toggle,
  onToggle,
  onSelect,
  onPress,
}: Props) {
  const { colors, spacing, radii, ms } = useAppTheme();
  const interactive = Boolean(onPress || onToggle || onSelect);

  const iconContainerBg = iconBg
    ? iconBg
    : danger
      ? colors.danger + '1E'
      : colors.surface;

  const iconColor = iconBg
    ? '#FFF'
    : danger
      ? colors.danger
      : selected || (toggle !== undefined && toggle)
        ? colors.primary
        : colors.textMuted;

  const content = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        minHeight: ms(54),
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.lg,
      }}
    >
      {icon ? (
        <View
          style={{
            width: ms(36),
            height: ms(36),
            borderRadius: radii.md,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: iconContainerBg,
          }}
        >
          <Ionicons name={icon} size={ms(18)} color={iconColor} />
        </View>
      ) : null}

      <View style={{ flex: 1, gap: 2 }}>
        <AppText
          variant="bodyMedium"
          color={danger ? 'danger' : selected || (toggle !== undefined && toggle) ? 'primary' : 'text'}
          numberOfLines={1}
        >
          {label}
        </AppText>
        {description ? (
          <AppText variant="caption" color="textMuted" numberOfLines={2}>
            {description}
          </AppText>
        ) : null}
      </View>

      {badge ? (
        <View
          style={{
            paddingHorizontal: spacing.sm,
            paddingVertical: 3,
            borderRadius: radii.pill,
            backgroundColor: badgeTone === 'danger' ? colors.danger + '1F' : colors.primarySoft,
          }}
        >
          <AppText variant="caption" color={badgeTone === 'danger' ? 'danger' : 'primary'}>
            {badge}
          </AppText>
        </View>
      ) : null}

      {toggle !== undefined ? (
        <Toggle on={toggle} />
      ) : selected ? (
        <Ionicons name="checkmark-circle" size={ms(20)} color={colors.primary} />
      ) : value ? (
        <AppText
          variant="captionMedium"
          color={valueColor ? undefined : 'primary'}
          style={{ maxWidth: ms(100), color: valueColor }}
          numberOfLines={1}
        >
          {value}
        </AppText>
      ) : onPress ? (
        <Ionicons name="chevron-forward-outline" size={ms(16)} color={colors.textMuted} />
      ) : null}
    </View>
  );

  if (!interactive) return content;

  return (
    <PressableOpacity
      accessibilityRole={
        toggle !== undefined ? 'switch' : onSelect || selected ? 'radio' : 'button'
      }
      accessibilityLabel={label}
      accessibilityState={
        toggle !== undefined
          ? { checked: toggle }
          : onSelect || selected
            ? { selected }
            : undefined
      }
      onPress={() => {
        selectionHaptic();
        if (onToggle) onToggle();
        else if (onSelect) onSelect();
        else onPress?.();
      }}
      pressedOpacity={0.65}
    >
      {content}
    </PressableOpacity>
  );
}
