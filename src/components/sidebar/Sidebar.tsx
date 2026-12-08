import Ionicons from "@expo/vector-icons/Ionicons";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { LinearGradient } from "expo-linear-gradient";
import { router, type Href } from "expo-router";
import { useCallback, useEffect } from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { AppText } from "@/components/ui/AppText";
import { useAuthStore } from "@/store/authStore";
import { useSideNavStore } from "@/store/sideNavStore";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";

import { SidebarMenuItem } from "./SidebarMenuItem";
import { SidebarPressable } from "./SidebarPressable";
import { SidebarProfileCard } from "./SidebarProfileCard";
import { SIDEBAR_MENU_GROUPS, type SidebarMenuId } from "./menu";
import { Logo } from "@/components/brand/Logo";

/** 1 = full screen (like Figma). Use 0.88 for a partial drawer with the dim background visible. */
const DRAWER_WIDTH_RATIO = 1;

/** Slide-in drawer rendered once in the root layout and opened from any header. */
export function Sidebar() {
  const { colors, spacing, radii, ms, width } = useAppTheme();
  const insets = useSafeAreaInsets();

  const open = useSideNavStore((state) => state.open);
  const activeMenuId = useSideNavStore((state) => state.activeMenuId);
  const closeSideNav = useSideNavStore((state) => state.closeSideNav);
  const setActiveMenu = useSideNavStore((state) => state.setActiveMenu);
  const logout = useAuthStore((state) => state.logout);

  const drawerWidth =
    DRAWER_WIDTH_RATIO >= 1
      ? width
      : Math.min(width * DRAWER_WIDTH_RATIO, ms(340));
  const slide = useSharedValue(0);
  const scrim = useSharedValue(0);

  useEffect(() => {
    slide.set(withTiming(open ? 1 : 0, { duration: open ? 260 : 200 }));
    scrim.set(withTiming(open ? 1 : 0, { duration: open ? 220 : 180 }));
  }, [open, scrim, slide]);

  const slideStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(slide.get(), [0, 1], [-drawerWidth, 0]) },
    ],
  }));
  const scrimStyle = useAnimatedStyle(() => ({ opacity: scrim.get() }));

  const navigate = useCallback(
    (href: Href, menuId?: SidebarMenuId) => {
      closeSideNav();
      if (menuId) setActiveMenu(menuId);
      router.push(href);
    },
    [closeSideNav, setActiveMenu],
  );

  const handleLogout = () => {
    selectionHaptic();
    closeSideNav();
    void logout();
  };

  return (
    <Modal
      visible={open}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={closeSideNav}
    >
      <View style={{ flex: 1 }}>
        {/* Scrim */}
        <Animated.View
          style={[
            {
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(0,0,0,0.52)",
            },
            scrimStyle,
          ]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close menu"
          onPress={closeSideNav}
          style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
        />

        {/* Drawer panel */}
        <Animated.View
          style={[
            {
              position: "absolute",
              left: 0,
              top: 0,
              bottom: 0,
              width: drawerWidth,
              backgroundColor: colors.card,
              paddingTop: insets.top,
              shadowColor: "#000",
              shadowOpacity: 0.22,
              shadowRadius: 28,
              shadowOffset: { width: 10, height: 0 },
              elevation: 20,
            },
            slideStyle,
          ]}
        >
          {/* Top bar: brand heart + close */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingHorizontal: spacing.lg,
              paddingVertical: spacing.xs,
            }}
          >
            <View
              style={{
                width: ms(42),
                height: ms(42),
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Logo size={ms(30)} />
            </View>

            <SidebarPressable
              accessibilityRole="button"
              accessibilityLabel="Close menu"
              hitSlop={10}
              onPress={closeSideNav}
              style={{
                width: ms(40),
                height: ms(40),
                borderRadius: ms(20),
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.cardBorder,
              }}
              pressedStyle={{ opacity: 0.6 }}
            >
              <Ionicons name="close" size={ms(20)} color={colors.text} />
            </SidebarPressable>
          </View>

          <ScrollView
            style={{ flex: 1 }}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: spacing.lg }}
          >
            {/* Profile card */}
            <SidebarProfileCard onPress={() => navigate("/settings/account")} />

            {/* Premium banner */}
            <SidebarPressable
              accessibilityRole="button"
              accessibilityLabel="Upgrade your plan"
              onPress={() => navigate("/home")}
              style={{
                marginHorizontal: spacing.lg,
                marginTop: spacing.md,
                borderRadius: radii.xl,
                overflow: "hidden",
              }}
              pressedStyle={{ opacity: 0.9 }}
            >
              <LinearGradient
                colors={["#FD595C", "#FF7A59"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: spacing.md,
                  padding: spacing.md,
                }}
              >
                <View
                  style={{
                    width: ms(44),
                    height: ms(44),
                    borderRadius: ms(22),
                    backgroundColor: "#FFFFFF",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <MaterialCommunityIcons
                    name="crown"
                    size={ms(24)}
                    color="#F5A524"
                  />
                </View>

                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="bodyMedium" style={{ color: "#FFFFFF" }}>
                    Upgrade Plan Now!
                  </AppText>
                  <AppText
                    variant="caption"
                    style={{ color: "rgba(255,255,255,0.9)" }}
                    numberOfLines={2}
                  >
                    Get more matches, see who likes you and stand out.
                  </AppText>
                </View>

                <Ionicons
                  name="chevron-forward"
                  size={ms(18)}
                  color="#FFFFFF"
                />
              </LinearGradient>
            </SidebarPressable>

            {/* Menu groups */}
            {SIDEBAR_MENU_GROUPS.map((group) => (
              <View key={group.id} style={{ marginTop: spacing.lg }}>
                <AppText
                  variant="caption"
                  color="textMuted"
                  style={{
                    paddingHorizontal: spacing.lg + spacing.md,
                    paddingBottom: spacing.xs,
                    textTransform: "uppercase",
                    letterSpacing: 0.8,
                  }}
                >
                  {group.title}
                </AppText>

                <View style={{ paddingHorizontal: spacing.sm, gap: 2 }}>
                  {group.items.map((item) => (
                    <SidebarMenuItem
                      key={item.id}
                      item={item}
                      active={activeMenuId === item.id}
                      onPress={() => navigate(item.href, item.id)}
                    />
                  ))}
                </View>
              </View>
            ))}
          </ScrollView>

          {/* Logout pinned at the bottom */}
          <View
            style={{
              paddingHorizontal: spacing.lg,
              paddingTop: spacing.md,
              paddingBottom: insets.bottom + spacing.md,
              borderTopWidth: 1,
              borderTopColor: colors.cardBorder,
            }}
          >
            <SidebarPressable
              accessibilityRole="button"
              accessibilityLabel="Log out"
              onPress={handleLogout}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: spacing.sm,
                minHeight: ms(50),
                borderRadius: radii.xl,
                borderWidth: 1,
                borderColor: colors.danger + "55",
                backgroundColor: colors.danger + "0D",
              }}
              pressedStyle={{ backgroundColor: colors.danger + "1F" }}
            >
              <Ionicons
                name="log-out-outline"
                size={ms(20)}
                color={colors.danger}
              />
              <AppText variant="bodyMedium" color="danger">
                Logout
              </AppText>
            </SidebarPressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
