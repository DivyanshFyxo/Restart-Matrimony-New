import { useCallback, useEffect, useRef } from "react";
import { Pressable, View, type LayoutChangeEvent } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { AppText } from "@/components/ui/AppText";
import type { MessageTabType } from "@/components/messages/message.types";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";

type MessagesTabsProps = {
  activeTab: MessageTabType;
  onTabChange: (tab: MessageTabType) => void;
  unreadCount: number;
  missedCallsCount: number;
};

type TabDef = {
  key: MessageTabType;
  label: string;
  badge?: number;
};

type TabBounds = { x: number; width: number };

const TIMING = { duration: 220 } as const;

export function MessagesTabs({
  activeTab,
  onTabChange,
  unreadCount,
  missedCallsCount,
}: MessagesTabsProps) {
  const { colors, spacing, radii, ms } = useAppTheme();
  const bounds = useRef<Partial<Record<MessageTabType, TabBounds>>>({});
  const indicatorX = useSharedValue(0);
  const indicatorWidth = useSharedValue(0);

  const tabs: TabDef[] = [
    { key: "all", label: "All" },
    {
      key: "unread",
      label: "Unread",
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    // {key: 'calls', label: 'Calls', badge: missedCallsCount > 0 ? missedCallsCount : undefined},
  ];

  const handleLayout = useCallback(
    (key: MessageTabType, event: LayoutChangeEvent) => {
      const next: TabBounds = {
        x: event.nativeEvent.layout.x,
        width: event.nativeEvent.layout.width,
      };
      bounds.current[key] = next;
      if (key === activeTab) {
        indicatorX.set(next.x);
        indicatorWidth.set(next.width);
      }
    },
    [activeTab, indicatorWidth, indicatorX],
  );

  useEffect(() => {
    const target = bounds.current[activeTab];
    indicatorX.set(withTiming(target?.x ?? 0, TIMING));
    indicatorWidth.set(withTiming(target?.width ?? 0, TIMING));
  }, [activeTab, indicatorWidth, indicatorX]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.get() }],
    width: indicatorWidth.get(),
    opacity: indicatorWidth.get() > 0 ? 1 : 0,
  }));

  return (
    <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }}>
      <View
        style={{
          flexDirection: "row",
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor: colors.cardBorder,
          borderRadius: radii.pill,
          padding: ms(4),
        }}
      >
        <Animated.View
          style={[
            {
              position: "absolute",
              top: ms(4),
              bottom: ms(4),
              left: 0,
              borderRadius: radii.pill,
              backgroundColor: colors.primarySoft,
              pointerEvents: "none",
            },
            indicatorStyle,
          ]}
        />
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <Pressable
              key={tab.key}
              onLayout={(event) => handleLayout(tab.key, event)}
              onPress={() => {
                if (tab.key !== activeTab) {
                  selectionHaptic();
                  onTabChange(tab.key);
                }
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              style={{
                flex: 1,
                minWidth: 0,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: spacing.xs,
                paddingVertical: spacing.sm,
                borderRadius: radii.pill,
              }}
            >
              <AppText
                variant="captionMedium"
                numberOfLines={1}
                style={{
                  color: isActive ? colors.primary : colors.textMuted,
                  fontSize: ms(12.5),
                  fontWeight: isActive ? "600" : "500",
                }}
              >
                {tab.label}
              </AppText>
              {tab.badge !== undefined && (
                <View
                  style={{
                    minWidth: ms(18),
                    height: ms(18),
                    flexShrink: 0,
                    borderRadius: radii.pill,
                    backgroundColor: isActive
                      ? colors.primary
                      : colors.primarySoft,
                    alignItems: "center",
                    justifyContent: "center",
                    paddingHorizontal: ms(4),
                  }}
                >
                  <AppText
                    style={{
                      color: isActive ? colors.textInverse : colors.primary,
                      fontSize: ms(10),
                      lineHeight: ms(13),
                      fontWeight: "700",
                    }}
                  >
                    {tab.badge > 9 ? "9+" : tab.badge}
                  </AppText>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
