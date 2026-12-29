import Constants from "expo-constants";
import { router, usePathname, type Href } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Modal, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { useMyProfile } from "@/api/profile/hooks/useProfile";
import { AppIcon } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { Doodle } from "@/components/ui/Doodle";
import { useAuthStore } from "@/store/authStore";
import { useSideNavStore } from "@/store/sideNavStore";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";

import { SidebarMenuItem } from "./SidebarMenuItem";
import { SidebarPressable } from "./SidebarPressable";
import { SidebarAppearance } from "./SidebarAppearance";
import { SidebarProfileCard } from "./SidebarProfileCard";
import {
  SIDEBAR_MENU_GROUPS,
  SIDEBAR_SHORTCUTS,
  type SidebarMenuId,
  type SidebarMenuItemConfig,
} from "./menu";

const DRAWER_WIDTH_RATIO = 1;
const OPEN_MS = 260;
const CLOSE_MS = 200;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const APP_VERSION = Constants.expoConfig?.version;

/** Route prefixes for each drawer section, so re-tapping a section is a no-op. */
const SECTION_PATHS: Partial<Record<SidebarMenuId, string[]>> = {
  kyc: ["/settings/kyc"],
  help: ["/settings/help", "/settings/helpAndSupport"],
  rate: ["/settings/rate"],
};

/** What the KYC row says, from the real status of the profile. */
const KYC_BADGE: Record<
  string,
  Pick<SidebarMenuItemConfig, "badge" | "badgeTone">
> = {
  pending: { badge: "To do", badgeTone: "danger" },
  in_review: { badge: "In review", badgeTone: "primary" },
  rejected: { badge: "Try again", badgeTone: "danger" },
  verified: { badge: "Verified", badgeTone: "primary" },
};

/** Slide-in drawer rendered once in the root layout and opened from any header. */
export function Sidebar() {
  const { colors, spacing, radii, ms, width } = useAppTheme();
  const insets = useSafeAreaInsets();

  const open = useSideNavStore((state) => state.open);
  const activeMenuId = useSideNavStore((state) => state.activeMenuId);
  const closeSideNav = useSideNavStore((state) => state.closeSideNav);
  const closeForNavigation = useSideNavStore(
    (state) => state.closeForNavigation,
  );
  const openSideNav = useSideNavStore((state) => state.openSideNav);
  const returnPath = useSideNavStore((state) => state.returnPath);
  const setActiveMenu = useSideNavStore((state) => state.setActiveMenu);
  const logout = useAuthStore((state) => state.logout);

  const { data: profile } = useMyProfile({ enabled: open });
  const kycBadge = profile?.kycStatus
    ? KYC_BADGE[profile.kycStatus]
    : undefined;

  const pathname = usePathname();

  // Once the user leaves the settings area, stop highlighting the last row.
  // Otherwise the drawer still marks KYC/Help as "current" after going Home.
  useEffect(() => {
    if (!pathname.startsWith("/settings/")) setActiveMenu(null);
  }, [pathname, setActiveMenu]);

  // Back from a page opened via the drawer: bring the drawer back instead of
  // leaving the user on the bare page underneath.
  const leftOrigin = useRef(false);
  useEffect(() => {
    if (!returnPath) {
      leftOrigin.current = false;
      return;
    }
    if (pathname !== returnPath) {
      leftOrigin.current = true;
      return;
    }
    if (leftOrigin.current) {
      leftOrigin.current = false;
      openSideNav();
    }
  }, [pathname, returnPath, openSideNav]);

  const drawerWidth =
    DRAWER_WIDTH_RATIO >= 1
      ? width
      : Math.min(width * DRAWER_WIDTH_RATIO, ms(340));

  const slide = useSharedValue(0);
  const scrim = useSharedValue(0);

  // Keep the Modal mounted until the close animation has finished,
  // otherwise the drawer disappears instantly instead of sliding out.
  const [mounted, setMounted] = useState(open);

  useEffect(() => {
    if (open) {
      // The native Modal must be mounted before its slide-in can run.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMounted(true);
      slide.set(withTiming(1, { duration: OPEN_MS }));
      scrim.set(withTiming(1, { duration: OPEN_MS - 40 }));
    } else {
      scrim.set(withTiming(0, { duration: CLOSE_MS - 20 }));
      slide.set(
        withTiming(0, { duration: CLOSE_MS }, (finished) => {
          if (finished) runOnJS(setMounted)(false);
        }),
      );
    }
  }, [open, scrim, slide]);

  const slideStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(slide.get(), [0, 1], [-drawerWidth, 0]) },
    ],
  }));
  const scrimStyle = useAnimatedStyle(() => ({ opacity: scrim.get() }));

  const navigate = useCallback(
    (href: Href, menuId?: SidebarMenuId) => {
      selectionHaptic();
      if (menuId) setActiveMenu(menuId);

      // Re-tapping the section you are already in should just close the
      // drawer, not stack a second copy that makes Back look broken.
      const sections = menuId ? SECTION_PATHS[menuId] : undefined;
      const inSection = sections?.some(
        (section) => pathname === section || pathname.startsWith(`${section}/`),
      );

      // The profile card points at the current tab; don't duplicate it either.
      const target =
        typeof href === "string" ? href.split("?")[0] : href.pathname;

      if (inSection || target === pathname) {
        closeSideNav();
        return;
      }

      // Remember where we came from so Back reopens the drawer.
      closeForNavigation(pathname);
      router.push(href);
    },
    [closeForNavigation, closeSideNav, pathname, setActiveMenu],
  );

  const handleLogout = useCallback(() => {
    selectionHaptic();
    Alert.alert("Log out?", "You will need to sign in again to continue.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log out",
        style: "destructive",
        onPress: () => {
          closeSideNav();
          void logout();
        },
      },
    ]);
  }, [closeSideNav, logout]);

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={closeSideNav}
    >
      <View style={{ flex: 1 }} accessibilityViewIsModal>
        {/* Scrim: dims the app and closes the drawer when tapped */}
        <AnimatedPressable
          accessibilityRole="button"
          accessibilityLabel="Close menu"
          onPress={closeSideNav}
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

        {/* Drawer panel */}
        <Animated.View
          style={[
            {
              position: "absolute",
              left: 0,
              top: 0,
              bottom: 0,
              width: drawerWidth,
              backgroundColor: colors.background,
              shadowColor: "#000",
              shadowOpacity: 0.22,
              shadowRadius: 28,
              shadowOffset: { width: 10, height: 0 },
              elevation: 20,
            },
            slideStyle,
          ]}
        >
          {/* Header: title, close and profile */}
          <SidebarProfileCard
            topInset={insets.top}
            onClose={closeSideNav}
            onPress={() => navigate("/profile")}
          />

          {/* Lists as tiles, overlapping the colored header */}
          <View
            style={{
              flexDirection: "row",
              marginTop: -ms(34),
              marginHorizontal: spacing.lg,
              paddingVertical: spacing.sm,
              borderRadius: radii.xl,
              borderWidth: 1,
              borderColor: colors.cardBorder,
              backgroundColor: colors.card,
            }}
          >
            {SIDEBAR_SHORTCUTS.map((item) => (
              <View key={item.id} style={{ flex: 1 }}>
                <SidebarPressable
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  accessibilityHint={item.description}
                  onPress={() => navigate(item.href, item.id)}
                  style={{
                    alignItems: "center",
                    gap: spacing.xs,
                    paddingVertical: spacing.sm,
                  }}
                  pressedStyle={{ opacity: 0.6 }}
                >
                  <AppIcon name={item.art} size={ms(30)} />
                  <AppText variant="label" numberOfLines={1}>
                    {item.label}
                  </AppText>
                </SidebarPressable>
              </View>
            ))}
          </View>

          <ScrollView
            style={{ flex: 1 }}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingBottom: spacing.lg,
            }}
          >
            {/* Premium */}
            {profile?.plan !== "premium" ? (
              <SidebarPressable
                accessibilityRole="button"
                accessibilityLabel="Go premium"
                onPress={() => navigate("/settings/premium")}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: spacing.md,
                  marginTop: spacing.md,
                  marginHorizontal: spacing.lg,
                  padding: spacing.lg,
                  borderRadius: radii.xl,
                  backgroundColor: colors.primarySoft,
                }}
                pressedStyle={{ opacity: 0.8 }}
              >
                <Doodle name="crown" width={ms(54)} />
                <View style={{ flex: 1 }}>
                  <AppText variant="h3">Go premium</AppText>
                  <AppText
                    variant="caption"
                    color="textMuted"
                    numberOfLines={2}
                  >
                    Unlimited swipes and chats, with no ads.
                  </AppText>
                </View>
                <AppIcon name="chevron" size={ms(20)} />
              </SidebarPressable>
            ) : null}

            {/* Menu groups */}
            {SIDEBAR_MENU_GROUPS.map((group) => (
              <View key={group.id} style={{ marginTop: spacing.lg }}>
                <AppText
                  variant="h3"
                  accessibilityRole="header"
                  style={{
                    paddingHorizontal: spacing.lg + spacing.xs,
                    paddingBottom: spacing.sm,
                  }}
                >
                  {group.title}
                </AppText>

                <View
                  style={{
                    marginHorizontal: spacing.lg,
                    padding: spacing.xs,
                    gap: 2,
                    borderRadius: radii.lg,
                    backgroundColor: colors.card,
                    borderWidth: 1,
                    borderColor: colors.cardBorder,
                  }}
                >
                  {group.items.map((item) => (
                    <SidebarMenuItem
                      key={item.id}
                      item={
                        item.id === "kyc" ? { ...item, ...kycBadge } : item
                      }
                      active={activeMenuId === item.id}
                      onPress={() => navigate(item.href, item.id)}
                    />
                  ))}
                </View>
              </View>
            ))}

            {/* Appearance */}
            <View style={{ marginTop: spacing.lg }}>
              <AppText
                variant="h3"
                accessibilityRole="header"
                style={{
                  paddingHorizontal: spacing.lg + spacing.xs,
                  paddingBottom: spacing.sm,
                }}
              >
                Appearance
              </AppText>
              <View style={{ marginHorizontal: spacing.lg }}>
                <SidebarAppearance />
              </View>
            </View>
          </ScrollView>

          {/* Logout pinned at the bottom */}
          <View
            style={{
              paddingHorizontal: spacing.lg,
              paddingTop: spacing.md,
              paddingBottom: insets.bottom + spacing.md,
              borderTopWidth: 1,
              borderTopColor: colors.cardBorder,
              gap: spacing.sm,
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
                minHeight: ms(52),
                borderRadius: radii.lg,
                backgroundColor: colors.primarySoft,
              }}
              pressedStyle={{ opacity: 0.7 }}
            >
              <AppIcon name="logout" size={ms(22)} />
              <AppText variant="bodyMedium">
                Log out
              </AppText>
            </SidebarPressable>

            {APP_VERSION ? (
              <AppText
                variant="caption"
                color="textMuted"
                style={{ textAlign: "center" }}
              >
                Restart Matrimony v{APP_VERSION}
              </AppText>
            ) : null}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
