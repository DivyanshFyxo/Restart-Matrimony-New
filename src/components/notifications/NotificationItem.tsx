import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import type { ComponentProps } from 'react';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { AppText } from '@/components/ui/AppText';
import {
  getNotificationTime,
  type NotificationItem as NotificationItemType,
  type NotificationType,
} from '@/components/notifications/notification.types';
import { useAppTheme } from '@/theme/useAppTheme';
import { lightImpactHaptic } from '@/utils/haptic';

type IconName = ComponentProps<typeof Ionicons>['name'];

const SPRING = { damping: 18, stiffness: 320, mass: 0.6 } as const;
const AVATAR_SIZE = 50;

const staticStyles = StyleSheet.create({
  fullWidth: { width: '100%' },
  flexOne: { flex: 1, minWidth: 0 },
  lineRow: { flexDirection: 'row', alignItems: 'center' },
});

type Presentation = {
  icon: IconName;
  tint: string;
  soft: string;
  label: string;
};

function getPresentation(
  type: NotificationType,
  colors: ReturnType<typeof useAppTheme>['colors'],
): Presentation {
  switch (type) {
    case 'interest':
      return {
        icon: 'heart',
        tint: colors.primary,
        soft: colors.primarySoft,
        label: 'Interested in you',
      };
    case 'match':
      return {
        icon: 'sparkles',
        tint: colors.accent,
        soft: colors.accentSoft,
        label: 'New match',
      };
    case 'like':
      return {
        icon: 'thumbs-up',
        tint: colors.primary,
        soft: colors.primarySoft,
        label: 'Liked your profile',
      };
    default:
      return {
        icon: 'megaphone',
        tint: colors.textMuted,
        soft: colors.card,
        label: 'Update',
      };
  }
}

function getInitials(name: string) {
  return name
    .trim()
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase();
}

type NotificationItemProps = {
  item: NotificationItemType;
  index?: number;
  onPress?: (item: NotificationItemType) => void;
};

/**
 * Line 1:  name ............ time  (dot)
 * Line 2:  description (up to 2 lines)
 * Line 3:  [icon  type label]
 *
 * IMPORTANT: Pressable has NO style function. Layout lives on the inner View
 * and the pressed color comes from state, so the row layout can never be lost.
 */
export function NotificationItem({ item, index = 0, onPress }: NotificationItemProps) {
  const { colors, spacing, ms, isDark } = useAppTheme();
  const [pressed, setPressed] = useState(false);
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  const presentation = getPresentation(item.type, colors);
  const isSystem = item.type === 'system';
  const unread = !item.isRead;
  const size = ms(AVATAR_SIZE);

  const unreadTint = isDark ? 'rgba(253,89,92,0.08)' : 'rgba(253,89,92,0.05)';
  const backgroundColor = pressed
    ? colors.primarySoft
    : unread
      ? unreadTint
      : colors.background;

  return (
    <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 45).duration(320)}>
      <Animated.View style={animatedStyle}>
        <Pressable
          onPress={() => {
            lightImpactHaptic();
            onPress?.(item);
          }}
          onPressIn={() => {
            setPressed(true);
            scale.set(withSpring(0.985, SPRING));
          }}
          onPressOut={() => {
            setPressed(false);
            scale.set(withSpring(1, SPRING));
          }}
          accessibilityRole="button"
          accessibilityLabel={`${item.name}, ${item.description}${unread ? ', unread' : ''}${item.profileId ? ', View profile' : ''}`}
          style={staticStyles.fullWidth}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'flex-start',
              width: '100%',
              minHeight: ms(84),
              paddingHorizontal: spacing.lg,
              paddingVertical: spacing.md,
              gap: spacing.md,
              backgroundColor,
            }}
          >
            {/* Unread accent bar */}
            {unread && (
              <View
                style={{
                  position: 'absolute',
                  left: 0,
                  top: ms(18),
                  bottom: ms(18),
                  width: ms(3.5),
                  backgroundColor: colors.primary,
                  borderTopRightRadius: ms(3),
                  borderBottomRightRadius: ms(3),
                }}
              />
            )}

            {/* Avatar or system icon */}
            <View style={{ position: 'relative', flexShrink: 0 }}>
              {isSystem ? (
                <View
                  style={{
                    width: size,
                    height: size,
                    borderRadius: size / 2,
                    backgroundColor: presentation.soft,
                    borderWidth: 1,
                    borderColor: colors.cardBorder,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name={presentation.icon} size={ms(22)} color={presentation.tint} />
                </View>
              ) : (
                <>
                  <View
                    style={{
                      width: size,
                      height: size,
                      borderRadius: size / 2,
                      backgroundColor: presentation.soft,
                      borderWidth: unread ? 2 : 1,
                      borderColor: unread ? colors.primary : colors.cardBorder,
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                    }}
                  >
                    {item.avatarUri ? (
                      <Image
                        source={item.avatarUri}
                        contentFit="cover"
                        transition={180}
                        style={StyleSheet.absoluteFill}
                      />
                    ) : (
                      <AppText
                        variant="bodyMedium"
                        style={{
                          color: presentation.tint,
                          fontSize: ms(16),
                          fontWeight: '600',
                        }}
                      >
                        {getInitials(item.name)}
                      </AppText>
                    )}
                  </View>

                  {/* Type badge */}
                  <View
                    style={{
                      position: 'absolute',
                      bottom: -ms(2),
                      right: -ms(2),
                      width: ms(21),
                      height: ms(21),
                      borderRadius: ms(11),
                      backgroundColor: presentation.tint,
                      borderWidth: 2,
                      borderColor: colors.background,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons name={presentation.icon} size={ms(11)} color={colors.textInverse} />
                  </View>
                </>
              )}
            </View>

            {/* Text column */}
            <View style={[staticStyles.flexOne, { gap: ms(4) }]}>
              {/* Line 1: name + time + unread dot */}
              <View style={[staticStyles.lineRow, { gap: ms(8) }]}>
                <AppText
                  variant="bodyMedium"
                  numberOfLines={1}
                  style={{
                    flex: 1,
                    color: colors.text,
                    fontSize: ms(15),
                    fontWeight: unread ? '700' : '600',
                  }}
                >
                  {item.name}
                </AppText>
                <AppText
                  variant="caption"
                  numberOfLines={1}
                  style={{
                    color: unread ? colors.primary : colors.textMuted,
                    fontSize: ms(11.5),
                    fontWeight: unread ? '600' : '400',
                  }}
                >
                  {getNotificationTime(item.timestamp)}
                </AppText>
                {unread && (
                  <View
                    style={{
                      width: ms(8),
                      height: ms(8),
                      borderRadius: ms(4),
                      backgroundColor: colors.primary,
                    }}
                  />
                )}
              </View>

              {/* Line 2: description */}
              <AppText
                variant="body"
                numberOfLines={2}
                style={{
                  color: unread ? colors.text : colors.textMuted,
                  fontSize: ms(13.5),
                  lineHeight: ms(19),
                  fontWeight: unread ? '500' : '400',
                }}
              >
                {item.description}
              </AppText>

              {/* Line 3: type chip */}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  alignSelf: 'flex-start',
                  gap: ms(5),
                  marginTop: ms(2),
                  paddingHorizontal: ms(9),
                  paddingVertical: ms(3),
                  borderRadius: ms(12),
                  backgroundColor: presentation.soft,
                }}
              >
                <Ionicons name={presentation.icon} size={ms(11)} color={presentation.tint} />
                <AppText
                  variant="caption"
                  numberOfLines={1}
                  style={{
                    color: presentation.tint,
                    fontSize: ms(11),
                    fontWeight: '600',
                  }}
                >
                  {presentation.label}
                </AppText>
              </View>
              {item.profileId ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: ms(5), marginTop: ms(5), paddingHorizontal: ms(10), paddingVertical: ms(5), borderRadius: ms(14), backgroundColor: colors.primarySoft }}>
                  <AppText variant="caption" color="primary" style={{ fontSize: ms(11), fontWeight: '600' }}>View profile</AppText>
                  <Ionicons name="arrow-forward" size={ms(12)} color={colors.primary} />
                </View>
              ) : null}
            </View>
          </View>
        </Pressable>

        <View
          style={{
            height: StyleSheet.hairlineWidth,
            backgroundColor: colors.border,
            marginLeft: spacing.lg + size + spacing.md,
          }}
        />
      </Animated.View>
    </Animated.View>
  );
}
