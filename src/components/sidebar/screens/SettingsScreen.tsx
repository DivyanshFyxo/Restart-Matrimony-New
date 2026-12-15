import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { PressableOpacity } from '@/components/ui/PressableOpacity';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { useSideNavStore } from '@/store/sideNavStore';
import { useAppTheme } from '@/theme/useAppTheme';
import { selectionHaptic } from '@/utils/haptic';

import type { SidebarMenuId } from '../menu';

type Props = {
  title: string;
  subtitle?: string;
  /** Links the screen back to its highlighted row in the drawer. */
  menuId?: SidebarMenuId;
  children: ReactNode;
};

/** Shared shell for every settings screen: plain white header, back, title, close. */
export function SettingsScreen({ title, subtitle, menuId, children }: Props) {
  const { colors, spacing, ms } = useAppTheme();
  const insets = useSafeAreaInsets();
  const setActiveMenu = useSideNavStore((state) => state.setActiveMenu);

  useEffect(() => {
    if (menuId) setActiveMenu(menuId);
  }, [menuId, setActiveMenu]);

  /**
   * Back follows history: Help -> FAQ -> Back returns to Help, and a screen
   * opened from the drawer returns to the tab it was opened from. Only when
   * there is no history (deep link) does it fall back to Home.
   */
  const handleBack = () => {
    selectionHaptic();
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/home');
  };

  /**
   * The X leaves the settings area completely: dismiss every settings screen
   * in the current history and land on the Home tab.
   */
  const handleClose = () => {
    selectionHaptic();
    router.dismissTo('/home');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Plain white header — matches Figma */}
      <View
        style={{
          backgroundColor: colors.card,
          paddingTop: insets.top,
          borderBottomWidth: 1,
          borderBottomColor: colors.cardBorder,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: spacing.md,
            paddingTop: spacing.xs,
            paddingBottom: spacing.md,
            gap: spacing.sm,
          }}
        >
          {/* Back */}
          <PressableOpacity
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={handleBack}
            pressedOpacity={0.6}
            style={{
              width: ms(36),
              height: ms(36),
              borderRadius: ms(18),
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.cardBorder,
            }}
          >
            <Ionicons name="chevron-back-outline" size={ms(20)} color={colors.text} />
          </PressableOpacity>

          {/* Title + subtitle */}
          <View style={{ flex: 1, gap: 1 }}>
            <AppText variant="h3" numberOfLines={1}>
              {title}
            </AppText>
            {subtitle ? (
              <AppText variant="caption" color="textMuted" numberOfLines={2}>
                {subtitle}
              </AppText>
            ) : null}
          </View>

          {/* Close (X) */}
          <PressableOpacity
            accessibilityRole="button"
            accessibilityLabel="Close and go to home"
            onPress={handleClose}
            pressedOpacity={0.6}
            style={{
              width: ms(36),
              height: ms(36),
              borderRadius: ms(18),
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.cardBorder,
            }}
          >
            <Ionicons name="close-outline" size={ms(20)} color={colors.text} />
          </PressableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{
          gap: spacing.md,
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.md,
          paddingBottom: insets.bottom + spacing.xxxl,
        }}
      >
        {children}
      </ScrollView>
    </View>
  );
}
