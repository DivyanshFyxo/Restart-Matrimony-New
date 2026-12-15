import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { PressableOpacity } from '@/components/ui/PressableOpacity';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { Logo } from '@/components/brand/Logo';
import { AppText } from '@/components/ui/AppText';
import { fonts } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';
import { lightImpactHaptic } from '@/utils/haptic';

type NotificationHeaderProps = {
  query?: string;
  onQueryChange?: (value: string) => void;
  unreadCount?: number;
  onMarkAllRead?: () => void;
};

export function NotificationHeader({
  query = '',
  onQueryChange,
  unreadCount = 0,
  onMarkAllRead,
}: NotificationHeaderProps) {
  const { colors, spacing, radii, ms } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [focused, setFocused] = useState(false);
  const focus = useSharedValue(0);

  const frameStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(
      focus.get(),
      [0, 1],
      [colors.cardBorder, colors.primary],
    ),
    shadowOpacity: focus.get() * 0.14,
  }));

  const setFocus = (value: boolean) => {
    focus.set(withTiming(value ? 1 : 0, { duration: 160 }));
    setFocused(value);
  };

  return (
    <View style={{ backgroundColor: colors.background, paddingTop: insets.top }}>
      {/* Title + mark-all-read */}
      <View
        style={{
          height: ms(60),
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: spacing.lg,
        }}
      >
        <Logo size={ms(34)} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <AppText variant="h2" style={{ fontFamily: 'Poppins_700Bold' }}>
            Notifications
          </AppText>
          {unreadCount > 0 && (
            <AppText
              variant="caption"
              color="primary"
              style={{ fontSize: ms(10), marginTop: ms(1), fontWeight: '500' }}
            >
              {unreadCount} new {unreadCount === 1 ? 'alert' : 'alerts'}
            </AppText>
          )}
        </View>
        <PressableOpacity
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Mark all notifications as read"
          disabled={unreadCount === 0}
          onPress={() => {
            lightImpactHaptic();
            onMarkAllRead?.();
          }}
          pressedOpacity={0.65}
          style={{
            width: ms(38),
            height: ms(38),
            borderRadius: radii.pill,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.primarySoft,
            opacity: unreadCount === 0 ? 0.45 : 1,
          }}
        >
          <Ionicons name="checkmark-done-outline" size={ms(20)} color={colors.primary} />
        </PressableOpacity>
      </View>

      {/* Live search */}
      <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }}>
        <Animated.View
          style={[
            {
              height: ms(44),
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.sm,
              backgroundColor: colors.card,
              borderRadius: radii.lg,
              borderWidth: 1,
              paddingHorizontal: spacing.md,
              shadowColor: colors.primary,
              shadowOffset: { width: 0, height: 4 },
              shadowRadius: ms(9),
            },
            frameStyle,
          ]}
        >
          <Ionicons
            name="search-outline"
            size={ms(18)}
            color={focused ? colors.primary : colors.textMuted}
          />
          <TextInput
            value={query}
            onChangeText={(value) => onQueryChange?.(value)}
            onFocus={() => setFocus(true)}
            onBlur={() => setFocus(false)}
            placeholder="Search notifications…"
            placeholderTextColor={colors.textMuted}
            autoCorrect={false}
            returnKeyType="search"
            accessibilityLabel="Search notifications"
            style={{
              flex: 1,
              color: colors.text,
              fontFamily: fonts.regular,
              fontSize: ms(13),
              paddingVertical: 0,
            }}
          />
          {query.length > 0 && (
            <Pressable
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              onPress={() => onQueryChange?.('')}
              style={{ opacity: 0.8 }}
            >
              <Ionicons name="close-circle" size={ms(18)} color={colors.textMuted} />
            </Pressable>
          )}
        </Animated.View>
      </View>
    </View>
  );
}
