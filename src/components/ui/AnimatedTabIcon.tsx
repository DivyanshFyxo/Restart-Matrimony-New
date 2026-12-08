// AnimatedTabIcon.tsx
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  interpolate,
} from 'react-native-reanimated';
import type { FC } from 'react';
import type { SvgProps } from 'react-native-svg';

import {
  homeIcon as HomeOutline,
  homeActiveIcon as HomeActive,
  matchesIcon as MatchesOutline,
  matchesActiveIcon as MatchesActive,
  messageIcon as MessagesOutline,
  messageActiveIcon as MessagesActive,
  notificationsIcon as NotificationsOutline,
  notificationsActiveIcon as NotificationsActive,
  profileIcon as ProfileOutline,
  profileActiveIcon as ProfileActive,
} from '@assets/index';

export type TabIconName = 'home' | 'messages' | 'matches' | 'notifications' | 'profile';

type IconPair = {
  outline: FC<SvgProps>;
  active: FC<SvgProps>;
};

const TAB_ICON_MAP: Record<TabIconName, IconPair> = {
  home: { outline: HomeOutline, active: HomeActive },
  matches: { outline: MatchesOutline, active: MatchesActive },
  messages: { outline: MessagesOutline, active: MessagesActive },
  notifications: { outline: NotificationsOutline, active: NotificationsActive },
  profile: { outline: ProfileOutline, active: ProfileActive },
};

type Props = {
  name: TabIconName;
  focused: boolean;
  size?: number;
  outlineColor?: string;
};

const SPRING = {
  damping: 18,
  stiffness: 220,
  mass: 0.7,
};

export function AnimatedTabIcon({
  name,
  focused,
  size = 26,
  outlineColor = '#667085',
}: Props) {
  const progress = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    progress.value = withSpring(focused ? 1 : 0, SPRING);
  }, [focused, progress]);

  const containerStyle = useAnimatedStyle(() => {
    const scale = interpolate(progress.value, [0, 1], [1, 1.12]);
    const translateY = interpolate(progress.value, [0, 1], [0, -2.5]);

    return {
      transform: [{ scale }, { translateY }],
    };
  });

  const activeStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
  }));

  const outlineStyle = useAnimatedStyle(() => ({
    opacity: 1 - progress.value,
  }));

  const icon = TAB_ICON_MAP[name] ?? TAB_ICON_MAP.home;
  const OutlineComponent = icon.outline;
  const ActiveComponent = icon.active;

  return (
    <Animated.View style={[{ width: size, height: size }, containerStyle]}>
      <Animated.View style={[StyleSheet.absoluteFill, outlineStyle]}>
        <OutlineComponent width={size} height={size} color={outlineColor} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, activeStyle]}>
        <ActiveComponent width={size} height={size} />
      </Animated.View>
    </Animated.View>
  );
}