import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import type { ComponentProps, ReactNode } from 'react';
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
  getDayLabel,
  getTimeLabel,
  type CallType,
  type MessageItem,
} from '@/components/messages/message.types';
import { useAppTheme } from '@/theme/useAppTheme';
import { lightImpactHaptic } from '@/utils/haptic';

type IconName = ComponentProps<typeof Ionicons>['name'];

/* ------------------------------------------------------------------ */
/* Avatar colors                                                       */
/* ------------------------------------------------------------------ */

type AvatarPalette = { bg: string; fg: string };
const FALLBACK_PALETTE: AvatarPalette = { bg: '#FFF1F2', fg: '#E11D48' };
const AVATAR_PALETTES_LIGHT: AvatarPalette[] = [
  { bg: '#FFF1F2', fg: '#E11D48' },
  { bg: '#F5F3FF', fg: '#7C3AED' },
  { bg: '#ECFEFF', fg: '#0E7490' },
  { bg: '#FFFBEB', fg: '#B45309' },
  { bg: '#F0FDF4', fg: '#166534' },
  { bg: '#FFF1F2', fg: '#BE185D' },
  { bg: '#EEF2FF', fg: '#4338CA' },
];
const AVATAR_PALETTES_DARK: AvatarPalette[] = [
  { bg: '#3B1219', fg: '#FF597B' },
  { bg: '#2D1B4E', fg: '#A78BFA' },
  { bg: '#0A2535', fg: '#67E8F9' },
  { bg: '#2D1D05', fg: '#FCD34D' },
  { bg: '#052E16', fg: '#6EE7B7' },
  { bg: '#3B0A1A', fg: '#FDA4AF' },
  { bg: '#1E1B4B', fg: '#A5B4FC' },
];

export function getAvatarPalette(name: string, isDark: boolean): AvatarPalette {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const palettes = isDark ? AVATAR_PALETTES_DARK : AVATAR_PALETTES_LIGHT;
  return palettes[Math.abs(hash) % palettes.length] ?? FALLBACK_PALETTE;
}

export function getInitials(name: string) {
  const parts = name.trim().split(' ').filter(Boolean);
  if (parts.length >= 2) {
    return ((parts[0]?.charAt(0) ?? '') + (parts[1]?.charAt(0) ?? '')).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

/* ------------------------------------------------------------------ */
/* Call + status helpers                                               */
/* ------------------------------------------------------------------ */

type CallPresentation = {
  icon: IconName;
  color: string;
  label: string;
  labelColor: 'danger' | 'success' | 'textMuted';
};

function getCallPresentation(type: CallType | undefined, duration?: string): CallPresentation {
  if (type === 'missed') {
    return { icon: 'call', color: '#EF4444', label: 'Missed call', labelColor: 'danger' };
  }
  if (type === 'incoming') {
    return {
      icon: 'arrow-down-outline',
      color: '#12B76A',
      label: `Incoming · ${duration ?? ''}`.trim(),
      labelColor: 'success',
    };
  }
  return {
    icon: 'arrow-up-outline',
    color: '#8944FF',
    label: `Outgoing · ${duration ?? ''}`.trim(),
    labelColor: 'textMuted',
  };
}

function getStatusIcon(
  status: MessageItem['messageStatus'],
  primary: string,
  muted: string,
): { icon: IconName; color: string } | undefined {
  if (!status) return undefined;
  if (status === 'sent') return { icon: 'checkmark-outline', color: muted };
  if (status === 'delivered') return { icon: 'checkmark-done-outline', color: muted };
  return { icon: 'checkmark-done', color: primary };
}

/* ------------------------------------------------------------------ */
/* Constants                                                           */
/* ------------------------------------------------------------------ */

const SPRING = { damping: 18, stiffness: 320, mass: 0.6 } as const;
const AVATAR_SIZE = 54;

const staticStyles = StyleSheet.create({
  fullWidth: { width: '100%' },
  flexOne: { flex: 1, minWidth: 0 },
  lineRow: { flexDirection: 'row', alignItems: 'center' },
});

type MessageItemProps = {
  item: MessageItem;
  index?: number;
  onPress?: () => void;
  onCallPress?: () => void;
};

export function MessageListItem(props: MessageItemProps) {
  return props.item.isCall ? <CallItem {...props} /> : <ChatItem {...props} />;
}

/* ------------------------------------------------------------------ */
/* Shared pieces                                                       */
/* ------------------------------------------------------------------ */

function Avatar({
  item,
  palette,
  size,
  call,
}: {
  item: MessageItem;
  palette: AvatarPalette;
  size: number;
  call?: CallPresentation;
}) {
  const { colors, ms } = useAppTheme();
  const isUnread = !item.isCall && item.unreadCount > 0;

  return (
    <View style={{ position: 'relative', flexShrink: 0 }}>
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: palette.bg,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          borderWidth: isUnread ? 2 : 1,
          borderColor: isUnread ? colors.primary : colors.cardBorder,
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
            style={{ color: palette.fg, fontSize: ms(17), fontWeight: '600' }}
          >
            {getInitials(item.name)}
          </AppText>
        )}
      </View>

      {call ? (
        <View
          style={{
            position: 'absolute',
            bottom: -ms(2),
            right: -ms(2),
            width: ms(20),
            height: ms(20),
            borderRadius: ms(10),
            backgroundColor: call.color,
            borderWidth: 2,
            borderColor: colors.background,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name={call.icon} size={ms(11)} color={colors.textInverse} />
        </View>
      ) : item.isOnline ? (
        <View
          style={{
            position: 'absolute',
            bottom: 0,
            right: 0,
            width: ms(14),
            height: ms(14),
            borderRadius: ms(7),
            backgroundColor: colors.success,
            borderWidth: 2.5,
            borderColor: colors.background,
          }}
        />
      ) : null}
    </View>
  );
}

function RowSeparator() {
  const { colors, spacing, ms } = useAppTheme();
  return (
    <View
      style={{
        height: StyleSheet.hairlineWidth,
        backgroundColor: colors.border,
        marginLeft: spacing.lg + ms(AVATAR_SIZE) + spacing.md,
      }}
    />
  );
}

/**
 * Shared row shell.
 * IMPORTANT: Pressable has NO style function. Layout lives on the inner View,
 * and the pressed color comes from state, so the row layout can never be lost.
 */
function RowShell({
  index,
  label,
  unread,
  onPress,
  children,
}: {
  index: number;
  label: string;
  unread?: boolean;
  onPress?: () => void;
  children: ReactNode;
}) {
  const { colors, spacing, ms, isDark } = useAppTheme();
  const [pressed, setPressed] = useState(false);
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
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
            onPress?.();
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
          accessibilityLabel={label}
          style={staticStyles.fullWidth}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              width: '100%',
              minHeight: ms(80),
              paddingHorizontal: spacing.lg,
              paddingVertical: spacing.md,
              gap: spacing.md,
              backgroundColor,
            }}
          >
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
            {children}
          </View>
        </Pressable>
        <RowSeparator />
      </Animated.View>
    </Animated.View>
  );
}

/* ------------------------------------------------------------------ */
/* Chat row                                                            */
/* ------------------------------------------------------------------ */

/**
 * Line 1:  name ............ time
 * Line 2:  [tick] preview ... unread badge
 */
function ChatItem({ item, index = 0, onPress }: MessageItemProps) {
  const { colors, ms, isDark } = useAppTheme();
  const palette = getAvatarPalette(item.name, isDark);
  const size = ms(AVATAR_SIZE);
  const hasUnread = item.unreadCount > 0;
  const status = getStatusIcon(item.messageStatus, colors.primary, colors.textMuted);

  const label = `${item.name}, ${item.lastMessage}${hasUnread ? `, ${item.unreadCount} unread` : ''}`;

  return (
    <RowShell index={index} label={label} unread={hasUnread} onPress={onPress}>
      <Avatar item={item} palette={palette} size={size} />

      <View style={[staticStyles.flexOne, { gap: ms(5) }]}>
        {/* Line 1 */}
        <View style={[staticStyles.lineRow, { gap: ms(8) }]}>
          <AppText
            variant="bodyMedium"
            numberOfLines={1}
            style={{
              flex: 1,
              color: colors.text,
              fontSize: ms(15),
              fontWeight: hasUnread ? '700' : '600',
            }}
          >
            {item.name}
          </AppText>
          <AppText
            variant="caption"
            numberOfLines={1}
            style={{
              color: hasUnread ? colors.primary : colors.textMuted,
              fontSize: ms(11.5),
              fontWeight: hasUnread ? '600' : '400',
            }}
          >
            {getTimeLabel(item.timestamp)}
          </AppText>
        </View>

        {/* Line 2 */}
        <View style={[staticStyles.lineRow, { gap: ms(6) }]}>
          {!hasUnread && status ? (
            <Ionicons name={status.icon} size={ms(15)} color={status.color} />
          ) : null}

          <AppText
            variant="body"
            numberOfLines={1}
            style={{
              flex: 1,
              color: hasUnread ? colors.text : colors.textMuted,
              fontSize: ms(13.5),
              fontWeight: hasUnread ? '500' : '400',
            }}
          >
            {item.lastMessage}
          </AppText>

          {hasUnread ? (
            <View
              style={{
                minWidth: ms(20),
                height: ms(20),
                borderRadius: ms(10),
                backgroundColor: colors.primary,
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: ms(6),
              }}
            >
              <AppText
                style={{
                  color: colors.textInverse,
                  fontSize: ms(11),
                  lineHeight: ms(14),
                  fontWeight: '700',
                }}
              >
                {item.unreadCount > 9 ? '9+' : item.unreadCount}
              </AppText>
            </View>
          ) : null}
        </View>
      </View>
    </RowShell>
  );
}

/* ------------------------------------------------------------------ */
/* Call row                                                            */
/* ------------------------------------------------------------------ */

function CallBackButton({ name, onPress }: { name: string; onPress?: () => void }) {
  const { colors, ms } = useAppTheme();
  const [pressed, setPressed] = useState(false);

  return (
    <Pressable
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={`Call ${name} back`}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      onPress={() => {
        lightImpactHaptic();
        onPress?.();
      }}
    >
      <View
        style={{
          width: ms(38),
          height: ms(38),
          borderRadius: ms(19),
          backgroundColor: colors.primarySoft,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: pressed ? 0.6 : 1,
          transform: [{ scale: pressed ? 0.94 : 1 }],
        }}
      >
        <Ionicons name="call-outline" size={ms(17)} color={colors.primary} />
      </View>
    </Pressable>
  );
}

/**
 * Line 1:  name ............ time          [call back]
 * Line 2:  call type + duration
 */
function CallItem({ item, index = 0, onPress, onCallPress }: MessageItemProps) {
  const { colors, ms, isDark } = useAppTheme();
  const palette = getAvatarPalette(item.name, isDark);
  const size = ms(AVATAR_SIZE);
  const call = getCallPresentation(item.callType, item.callDuration);
  const isMissed = item.callType === 'missed';

  const label = `${item.name}, ${call.label}, ${getDayLabel(item.timestamp)}`;

  return (
    <RowShell index={index} label={label} onPress={onPress}>
      <Avatar item={item} palette={palette} size={size} call={call} />

      <View style={[staticStyles.flexOne, { gap: ms(5) }]}>
        <View style={[staticStyles.lineRow, { gap: ms(8) }]}>
          <AppText
            variant="bodyMedium"
            numberOfLines={1}
            style={{
              flex: 1,
              color: isMissed ? call.color : colors.text,
              fontSize: ms(15),
              fontWeight: '600',
            }}
          >
            {item.name}
          </AppText>
          <AppText
            variant="caption"
            color="textMuted"
            numberOfLines={1}
            style={{ fontSize: ms(11.5) }}
          >
            {getTimeLabel(item.timestamp)}
          </AppText>
        </View>

        <AppText
          variant="caption"
          color={call.labelColor}
          numberOfLines={1}
          style={{ fontSize: ms(13.5) }}
        >
          {call.label}
        </AppText>
      </View>

      <CallBackButton name={item.name} onPress={onCallPress} />
    </RowShell>
  );
}
