import { router } from 'expo-router';
import { useEffect, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { IconButton } from '@/components/ui/IconButton';
import { useSideNavStore } from '@/store/sideNavStore';
import { useAppTheme } from '@/theme/useAppTheme';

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
  const { colors, spacing } = useAppTheme();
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
          <IconButton icon="chevron-back" accessibilityLabel="Go back" onPress={handleBack} />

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
          <IconButton
            icon="close"
            accessibilityLabel="Close and go to home"
            onPress={handleClose}
          />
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
