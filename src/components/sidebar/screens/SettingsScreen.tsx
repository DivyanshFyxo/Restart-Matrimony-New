import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useCanGoBack } from 'expo-router';
import { useEffect, type ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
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
export function SettingsScreen({ title, menuId, children }: Props) {
  const { colors, spacing, ms } = useAppTheme();
  const insets = useSafeAreaInsets();
  const canGoBack = useCanGoBack();
  const setActiveMenu = useSideNavStore((state) => state.setActiveMenu);

  useEffect(() => {
    if (menuId) setActiveMenu(menuId);
  }, [menuId, setActiveMenu]);

  const handleBack = () => (canGoBack ? router.back() : router.replace('/home'));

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
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={handleBack}
            style={({ pressed }) => ({
              width: ms(36),
              height: ms(36),
              borderRadius: ms(18),
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.cardBorder,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <Ionicons name="chevron-back-outline" size={ms(20)} color={colors.text} />
          </Pressable>

          {/* Title */}
          <AppText variant="h3" numberOfLines={1} style={{ flex: 1 }}>
            {title}
          </AppText>

          {/* Close (X) */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={handleBack}
            style={({ pressed }) => ({
              width: ms(36),
              height: ms(36),
              borderRadius: ms(18),
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.cardBorder,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <Ionicons name="close-outline" size={ms(20)} color={colors.text} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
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
