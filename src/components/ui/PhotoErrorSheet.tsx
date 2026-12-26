import Ionicons from '@expo/vector-icons/Ionicons';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePhotoErrorStore } from '@/store/photoErrorStore';
import { useAppTheme } from '@/theme/useAppTheme';

import { AppText } from './AppText';
import { Button } from './Button';

/** Bottom sheet explaining why a photo can't be used. Rendered once in the root layout. */
export function PhotoErrorSheet() {
  const { colors, spacing, radii, ms } = useAppTheme();
  const insets = useSafeAreaInsets();
  const visible = usePhotoErrorStore((state) => state.visible);
  const error = usePhotoErrorStore((state) => state.error);
  const hide = usePhotoErrorStore((state) => state.hide);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={hide}
    >
      <View style={{ flex: 1, justifyContent: 'flex-end' }} accessibilityViewIsModal>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close message"
          onPress={hide}
          style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.45)' }]}
        />
        <View
          style={{
            alignItems: 'center',
            gap: spacing.sm,
            paddingTop: spacing.xl,
            paddingHorizontal: spacing.xl,
            paddingBottom: insets.bottom + spacing.lg,
            borderTopLeftRadius: radii.xl,
            borderTopRightRadius: radii.xl,
            backgroundColor: colors.card,
          }}
        >
          <View
            style={{
              width: ms(64),
              height: ms(64),
              borderRadius: ms(32),
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.primarySoft,
            }}
          >
            <Ionicons name="image-outline" size={ms(30)} color={colors.primary} />
          </View>
          <AppText variant="h3" align="center" accessibilityRole="header">
            {error?.title}
          </AppText>
          <AppText color="textMuted" align="center" style={{ marginBottom: spacing.md }}>
            {error?.message}
          </AppText>
          <Button title="OK, got it" size="md" shape="pill" onPress={hide} />
        </View>
      </View>
    </Modal>
  );
}
