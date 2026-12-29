import { useEffect } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/ui/AppIcon';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { useAppTheme } from '@/theme/useAppTheme';

export type MarkAllReadStage = 'confirm' | 'saving' | 'done' | 'error';

type MarkAllReadSheetProps = {
  /** null keeps the sheet closed. */
  stage: MarkAllReadStage | null;
  unreadCount: number;
  onConfirm: () => void;
  onClose: () => void;
};

/** How long the "All caught up" message stays before it closes itself. */
const DONE_MS = 1800;

/** Asks before marking every notification as read, then confirms it worked. */
export function MarkAllReadSheet({ stage, unreadCount, onConfirm, onClose }: MarkAllReadSheetProps) {
  const { colors, spacing, radii, ms } = useAppTheme();
  const insets = useSafeAreaInsets();
  const saving = stage === 'saving';
  const done = stage === 'done';
  const close = saving ? () => undefined : onClose;

  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(onClose, DONE_MS);
    return () => clearTimeout(timer);
  }, [done, onClose]);

  const title = done
    ? 'All caught up'
    : stage === 'error'
      ? 'Could not update notifications'
      : 'Mark all as read?';
  const message = done
    ? 'Every notification is marked as read.'
    : stage === 'error'
      ? 'Check your connection and try again.'
      : unreadCount === 1
        ? 'Your 1 unread notification will be marked as read. It stays in your list.'
        : `Your ${unreadCount} unread notifications will be marked as read. They stay in your list.`;

  return (
    <Modal visible={stage !== null} transparent animationType="fade" statusBarTranslucent onRequestClose={close}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }} accessibilityViewIsModal>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={close}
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
          <AppIcon name={done ? 'verify' : 'bell'} size={ms(56)} />
          <AppText variant="h3" align="center" accessibilityRole="header" accessibilityLiveRegion="polite">
            {title}
          </AppText>
          <AppText color="textMuted" align="center" style={{ marginBottom: spacing.md }}>
            {message}
          </AppText>
          {done ? null : (
            <View style={{ flexDirection: 'row', gap: spacing.md }}>
              <View style={{ flex: 1 }}>
                <Button title="Cancel" variant="surface" size="md" shape="pill" disabled={saving} onPress={onClose} />
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  title={stage === 'error' ? 'Try again' : 'Mark as read'}
                  size="md"
                  shape="pill"
                  loading={saving}
                  onPress={onConfirm}
                />
              </View>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}
