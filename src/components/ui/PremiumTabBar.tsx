// PremiumTabBar.tsx
import type { ComponentProps } from "react";
import { useEffect, useMemo, useState } from "react";
import {
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useColorScheme,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BlurView } from "expo-blur";
import { selectionHaptic } from "@/utils/haptic";
import type { Tabs } from "expo-router/js-tabs";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { AnimatedTabIcon, type TabIconName } from "./AnimatedTabIcon";
import { THEME } from "@/theme/colors";
import { useChatUnreadCount } from "@/api/chat/hooks/useChat";
import { useNotificationUnreadCount } from "@/api/notifications/hooks/useNotifications";
import { useNotificationsStore } from "@/api/notifications/store/notifications.store";

export type BottomTabBarProps =
  NonNullable<ComponentProps<typeof Tabs>["tabBar"]> extends (
    props: infer P,
  ) => unknown
    ? P
    : never;

const ICONS: Record<string, TabIconName> = {
  home: "home",
  messages: "messages",
  matches: "matches",
  notifications: "notifications",
  profile: "profile",
};

const BAR_HEIGHT = 64;
const SIDE_MARGIN = 10;
const PILL_SIZE = 46;

function TabBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  const label = count > 99 ? '99+' : String(count);
  return (
    <View style={[styles.badge, label.length > 2 && styles.badgeWide]}>
      <Text style={styles.badgeText}>{label}</Text>
    </View>
  );
}

/** Total height of the floating tab bar, for screens that must clear it (e.g. match cards). */
export const FLOATING_TAB_BAR_HEIGHT = BAR_HEIGHT;

/** Gap between the floating tab bar and the bottom of the screen, per platform. */
export function floatingTabBarBottomInset(bottomInset: number): number {
  return Platform.OS === "ios"
    ? Math.max(bottomInset - IOS_INSET_REDUCTION, IOS_MIN_GAP)
    : Math.max(bottomInset + ANDROID_EXTRA_GAP, ANDROID_EXTRA_GAP);
}

// Gap between the bar and the bottom of the screen.
// On iOS the home indicator area (insets.bottom, ~34pt) is already empty,
// so we sit the bar partly inside it instead of adding extra space on top.
const IOS_MIN_GAP = 8;
const IOS_INSET_REDUCTION = 16; // how much of the home-indicator area we "reuse"
const ANDROID_EXTRA_GAP = 5;

const SPRING = {
  damping: 20,
  stiffness: 240,
  mass: 0.8,
};

export function PremiumTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
}: BottomTabBarProps) {
  const isDark = useColorScheme() === "dark";
  const t = THEME[isDark ? "dark" : "light"];

  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const bottomInset = floatingTabBarBottomInset(insets.bottom);

  const visibleRoutes = useMemo(() => {
    return state.routes.filter((route) => {
      const options = descriptors[route.key]?.options;
      if (!options) return true;

      const itemStyle = options.tabBarItemStyle as
        { display?: string } | undefined;
      if (itemStyle?.display === "none") return false;

      if (typeof options.tabBarButton === "function") {
        try {
          if (options.tabBarButton({} as never) === null) return false;
        } catch {
          // ignore
        }
      }
      return true;
    });
  }, [state.routes, descriptors]);

  const activeRouteKey = state.routes[state.index]?.key;
  const activeIndex = Math.max(
    0,
    visibleRoutes.findIndex((r) => r.key === activeRouteKey),
  );

  // These queries run continuously so both badges stay current.
  const messagesUnread = useChatUnreadCount();
  useNotificationUnreadCount();
  const notificationsUnread = useNotificationsStore((s) => s.unreadCount);

  const badgeFor = (routeName: string): number => {
    if (routeName === 'messages') {
      return messagesUnread.data?.count ?? 0;
    }
    if (routeName === 'notifications') {
      return notificationsUnread;
    }
    return 0;
  };

  const barWidth = width - SIDE_MARGIN * 2;
  const tabWidth = barWidth / (visibleRoutes.length || 1);
  const x = useSharedValue(activeIndex * tabWidth);

  useEffect(() => {
    x.value = withSpring(activeIndex * tabWidth, SPRING);
  }, [activeIndex, tabWidth, x]);

  const pillStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { translateX: x.value + (tabWidth - PILL_SIZE) / 2 },
        { scale: 1 },
      ],
    };
  });

  // Slide the floating bar away while the keyboard is open (e.g. searching
  // chats or notifications) instead of letting it ride up over the keyboard.
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const hideProgress = useSharedValue(0);

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const showSub = Keyboard.addListener(showEvent, () =>
      setKeyboardVisible(true),
    );
    const hideSub = Keyboard.addListener(hideEvent, () =>
      setKeyboardVisible(false),
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    hideProgress.set(
      withSpring(keyboardVisible ? 1 : 0, SPRING),
    );
  }, [keyboardVisible, hideProgress]);

  const wrapperStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY:
          hideProgress.get() * (BAR_HEIGHT + bottomInset + 16),
      },
    ],
    opacity: 1 - hideProgress.get(),
  }));

  return (
    <Animated.View
      pointerEvents={keyboardVisible ? "none" : "box-none"}
      accessibilityElementsHidden={keyboardVisible}
      importantForAccessibility={keyboardVisible ? "no-hide-descendants" : "auto"}
      style={[styles.wrapper, { bottom: bottomInset }, wrapperStyle]}
    >
      <View
        style={[
          styles.bar,
          {
            width: barWidth,
            borderColor:
              Platform.OS === "ios" && !isDark
                ? "rgba(255,255,255,0.35)"
                : t.border,
            borderWidth:
              Platform.OS === "ios"
                ? StyleSheet.hairlineWidth * 0.7
                : StyleSheet.hairlineWidth,
            shadowColor: Platform.OS === "ios" ? "#000000" : t.shadow,
            shadowOpacity: Platform.OS === "ios" ? 0.18 : t.shadowOpacity,
            shadowOffset:
              Platform.OS === "ios"
                ? { width: 0, height: 6 }
                : { width: 0, height: 10 },
            shadowRadius: Platform.OS === "ios" ? 18 : 24,
            elevation: Platform.OS === "ios" ? 8 : 12,
            ...(Platform.OS === "ios" && {
              backgroundColor: "rgba(255,255,255,0.08)",
            }),
          },
        ]}
      >
        <BlurView
          intensity={Platform.OS === "ios" ? 64 : 48}
          tint={t.blurTint}
          style={StyleSheet.absoluteFill}
        />
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor:
                Platform.OS === "ios" && !isDark
                  ? "rgba(255,255,255,0.12)"
                  : isDark && Platform.OS === "ios"
                    ? "rgba(31,24,43,0.6)"
                    : t.overlay,
            },
          ]}
        />

        {/* Active pill */}
        <Animated.View
          style={[
            styles.pill,
            {
              backgroundColor:
                Platform.OS === "ios" && !isDark
                  ? "rgba(255,255,255,0.9)"
                  : t.pill,
            },
            pillStyle,
          ]}
        />

        {visibleRoutes.map((route, index) => {
          const focused = activeIndex === index;
          const iconName = ICONS[route.name] as TabIconName ?? "home";
          const badgeCount = badgeFor(route.name);

          const onPress = () => {
            const event = emitter.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });

            if (!focused && !event.defaultPrevented) {
              selectionHaptic();
              navigateToTab(route.key);
            }
          };

          const onLongPress = () => {
            emitter.emit({
              type: "tabLongPress",
              target: route.key,
            });
          };

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              onLongPress={onLongPress}
              accessibilityRole="button"
              accessibilityState={focused ? { selected: true } : {}}
              style={[styles.tab, { width: tabWidth }]}
            >
              <AnimatedTabIcon
                name={iconName}
                focused={focused}
                outlineColor={t.inactiveIcon}
              />
              <TabBadge count={badgeCount} />
            </Pressable>
          );
        })}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  bar: {
    height: BAR_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: BAR_HEIGHT / 2,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },
  pill: {
    position: "absolute",
    left: 0,
    top: (BAR_HEIGHT - PILL_SIZE) / 2,
    width: PILL_SIZE,
    height: PILL_SIZE,
    borderRadius: PILL_SIZE / 2,
  },
  tab: {
    height: BAR_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: 8,
    right: 8,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#FD595C',
    borderWidth: 2,
    borderColor: Platform.OS === 'ios' ? 'rgba(255,255,255,0.1)' : '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeWide: {
    minWidth: 26,
    borderRadius: 10,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
    lineHeight: 12,
    includeFontPadding: false,
  },
});
