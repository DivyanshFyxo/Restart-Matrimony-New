import { BlurView } from "expo-blur";
import {
  GlassView,
  isGlassEffectAPIAvailable,
  isLiquidGlassAvailable,
} from "expo-glass-effect";
import type { Tabs } from "expo-router/js-tabs";
import { useEffect, useMemo, useState, type ComponentProps } from "react";
import {
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useChatUnreadCount } from "@/api/chat/hooks/useChat";
import { useNotificationUnreadCount } from "@/api/notifications/hooks/useNotifications";
import { useNotificationsStore } from "@/api/notifications/store/notifications.store";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";

import { AnimatedTabIcon, type TabIconName } from "./AnimatedTabIcon";

export type BottomTabBarProps =
  NonNullable<ComponentProps<typeof Tabs>["tabBar"]> extends (
    props: infer P,
  ) => unknown
    ? P
    : never;

const IS_IOS = Platform.OS === "ios";
/** Real Liquid Glass needs iOS 26+. Older iPhones get a blur, Android a solid bar. */
const HAS_LIQUID_GLASS =
  IS_IOS && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

const BAR_HEIGHT = 64;
const BAR_PADDING = 5;
const SIDE_MARGIN = 12;
/** Keeps the tabs within reach of each other on tablets. */
const MAX_BAR_WIDTH = 480;

/**
 * iOS marks the whole tab, like its own tab bars. Android uses a smaller pill
 * behind the icon, like Material.
 */
const MARKER_HEIGHT = IS_IOS ? BAR_HEIGHT - BAR_PADDING * 2 : 40;
const ANDROID_MARKER_WIDTH = 60;

const SPRING = { damping: 22, stiffness: 260, mass: 0.8 };

/** Total height of the floating tab bar, for screens that must clear it (e.g. match cards). */
export const FLOATING_TAB_BAR_HEIGHT = BAR_HEIGHT;

// On iOS the home indicator area (insets.bottom, ~34pt) is already empty,
// so the bar sits partly inside it instead of adding extra space on top.
const IOS_MIN_GAP = 8;
const IOS_INSET_REDUCTION = 16;
const ANDROID_EXTRA_GAP = 5;

/** Gap between the floating tab bar and the bottom of the screen, per platform. */
export function floatingTabBarBottomInset(bottomInset: number): number {
  return IS_IOS
    ? Math.max(bottomInset - IOS_INSET_REDUCTION, IOS_MIN_GAP)
    : bottomInset + ANDROID_EXTRA_GAP;
}

const isTabIcon = (name: string): name is TabIconName =>
  ["home", "messages", "matches", "notifications", "profile"].includes(name);

export function PremiumTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
}: BottomTabBarProps) {
  const { colors, isDark } = useAppTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const bottomInset = floatingTabBarBottomInset(insets.bottom);

  const routes = useMemo(
    () => state.routes.filter((route) => isTabIcon(route.name)),
    [state.routes],
  );
  const activeKey = state.routes[state.index]?.key;
  const activeIndex = Math.max(
    0,
    routes.findIndex((route) => route.key === activeKey),
  );

  // These queries run continuously so both badges stay current.
  const messagesUnread = useChatUnreadCount().data?.count ?? 0;
  useNotificationUnreadCount();
  const notificationsUnread = useNotificationsStore((s) => s.unreadCount);
  const badges: Partial<Record<string, number>> = {
    messages: messagesUnread,
    notifications: notificationsUnread,
  };

  const barWidth = Math.min(width - SIDE_MARGIN * 2, MAX_BAR_WIDTH);
  const tabWidth = (barWidth - BAR_PADDING * 2) / (routes.length || 1);
  const markerWidth = IS_IOS ? tabWidth : ANDROID_MARKER_WIDTH;

  // Counted in tabs, not points, so rotating the phone keeps it in place.
  const position = useSharedValue(activeIndex);
  useEffect(() => {
    position.set(withSpring(activeIndex, SPRING));
  }, [activeIndex, position]);
  const markerStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX:
          BAR_PADDING +
          position.get() * tabWidth +
          (tabWidth - markerWidth) / 2,
      },
    ],
  }));

  // Slide the bar away while the keyboard is open instead of letting it ride
  // up over the keyboard. Only moved, never faded: fading turns the glass off.
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const hidden = useSharedValue(0);
  useEffect(() => {
    const show = Keyboard.addListener(
      IS_IOS ? "keyboardWillShow" : "keyboardDidShow",
      () => setKeyboardVisible(true),
    );
    const hide = Keyboard.addListener(
      IS_IOS ? "keyboardWillHide" : "keyboardDidHide",
      () => setKeyboardVisible(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  useEffect(() => {
    hidden.set(withTiming(keyboardVisible ? 1 : 0, { duration: 220 }));
  }, [keyboardVisible, hidden]);
  const wrapperStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: hidden.get() * (BAR_HEIGHT + bottomInset + 40) },
    ],
  }));

  return (
    <Animated.View
      pointerEvents={keyboardVisible ? "none" : "box-none"}
      accessibilityElementsHidden={keyboardVisible}
      importantForAccessibility={
        keyboardVisible ? "no-hide-descendants" : "auto"
      }
      style={[styles.wrapper, { bottom: bottomInset }, wrapperStyle]}
    >
      <View
        accessibilityRole="tablist"
        style={[
          styles.bar,
          {
            width: barWidth,
            boxShadow: isDark
              ? "0 8px 24px rgba(0,0,0,0.45)"
              : "0 6px 22px rgba(43,28,64,0.14)",
          },
        ]}
      >
        <BarSurface />

        <Animated.View
          style={[
            styles.marker,
            {
              width: markerWidth,
              backgroundColor: isDark
                ? "rgba(253,89,92,0.2)"
                : "rgba(253,89,92,0.12)",
            },
            markerStyle,
          ]}
        />

        {routes.map((route, index) => {
          const options = descriptors[route.key]?.options;
          const focused = activeIndex === index;
          return (
            <TabButton
              key={route.key}
              icon={route.name as TabIconName}
              label={
                options?.tabBarAccessibilityLabel ?? options?.title ?? route.name
              }
              width={tabWidth}
              focused={focused}
              badge={badges[route.name] ?? 0}
              badgeRing={isDark ? colors.tabBar : "#FFFFFF"}
              onPress={() => {
                const event = emitter.emit({
                  type: "tabPress",
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) {
                  selectionHaptic();
                  navigateToTab(route.key);
                }
              }}
              onLongPress={() =>
                emitter.emit({ type: "tabLongPress", target: route.key })
              }
            />
          );
        })}
      </View>
    </Animated.View>
  );
}

/** What the bar is made of on this phone. */
function BarSurface() {
  const { colors, isDark } = useAppTheme();
  const edge = {
    borderRadius: BAR_HEIGHT / 2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: isDark ? "rgba(255,255,255,0.16)" : "rgba(43,28,64,0.12)",
  };

  if (HAS_LIQUID_GLASS) {
    return (
      <GlassView
        pointerEvents="none"
        glassEffectStyle="regular"
        colorScheme={isDark ? "dark" : "light"}
        // Enough color to keep the labels readable over photos.
        tintColor={isDark ? "rgba(28,22,38,0.7)" : "rgba(255,255,255,0.7)"}
        style={[StyleSheet.absoluteFill, edge]}
      />
    );
  }

  if (IS_IOS) {
    return (
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, edge, styles.clip]}
      >
        <BlurView
          intensity={60}
          tint={isDark ? "dark" : "light"}
          style={StyleSheet.absoluteFill}
        />
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: isDark
                ? "rgba(28,22,38,0.75)"
                : "rgba(255,255,255,0.75)",
            },
          ]}
        />
      </View>
    );
  }

  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        edge,
        { backgroundColor: colors.tabBar },
      ]}
    />
  );
}

type TabButtonProps = {
  icon: TabIconName;
  /** Read out by screen readers; the bar shows only icons. */
  label: string;
  width: number;
  focused: boolean;
  badge: number;
  badgeRing: string;
  onPress: () => void;
  onLongPress: () => void;
};

function TabButton({
  icon,
  label,
  width,
  focused,
  badge,
  badgeRing,
  onPress,
  onLongPress,
}: TabButtonProps) {
  const { isDark } = useAppTheme();

  const pressed = useSharedValue(0);
  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - pressed.get() * 0.08 }],
  }));

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={() => pressed.set(withTiming(1, { duration: 80 }))}
      onPressOut={() => pressed.set(withTiming(0, { duration: 160 }))}
      accessibilityRole="tab"
      accessibilityLabel={
        badge > 0 ? `${label}, ${badge} unread` : label
      }
      accessibilityState={{ selected: focused }}
      style={[styles.tab, { width }]}
    >
      <Animated.View style={[styles.tabContent, pressStyle]}>
        <View>
          <AnimatedTabIcon
            name={icon}
            focused={focused}
            outlineColor={isDark ? "#B3A8C4" : "#857D90"}
          />
          {badge > 0 ? (
            <View style={[styles.badge, { borderColor: badgeRing }]}>
              <Text maxFontSizeMultiplier={1} style={styles.badgeText}>
                {badge > 99 ? "99+" : badge}
              </Text>
            </View>
          ) : null}
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  bar: {
    height: BAR_HEIGHT,
    flexDirection: "row",
    paddingHorizontal: BAR_PADDING,
    borderRadius: BAR_HEIGHT / 2,
  },
  clip: { overflow: "hidden" },
  marker: {
    position: "absolute",
    left: 0,
    top: (BAR_HEIGHT - MARKER_HEIGHT) / 2,
    height: MARKER_HEIGHT,
    borderRadius: MARKER_HEIGHT / 2,
  },
  tab: { height: BAR_HEIGHT },
  tabContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: -6,
    left: 13,
    minWidth: 19,
    height: 19,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    borderWidth: 2,
    backgroundColor: "#FD595C",
  },
  badgeText: {
    color: "#FFFFFF",
    fontFamily: "Poppins_600SemiBold",
    fontSize: 10,
    lineHeight: 14,
    includeFontPadding: false,
  },
});
