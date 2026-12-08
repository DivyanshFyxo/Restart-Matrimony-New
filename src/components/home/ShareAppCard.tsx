import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { useAppTheme } from '@/theme/useAppTheme';

type ShareAppCardProps = { onShare: () => void };

export function ShareAppCard({ onShare }: ShareAppCardProps) {
  const { colors, spacing, radii, ms, scale } = useAppTheme();
  const art = scale(118);

  return (
    <View
      style={{
        backgroundColor: colors.primarySoft,
        borderRadius: radii.lg,
        padding: spacing.lg,
        flexDirection: 'row',
        alignItems: 'center',
        overflow: 'hidden',
      }}
    >
      <View style={{ flex: 1, gap: spacing.xs, paddingRight: spacing.sm }}>
        <AppText variant="h3">Share with friends</AppText>
        <AppText variant="caption" color="textMuted">
          Help your friends fall in love again through Restart Matrimony!
        </AppText>
        <View style={{ marginTop: spacing.sm }}>
          <Button
            title="Share Now"
            variant="surface"
            size="xs"
            shape="pill"
            fullWidth={false}
            textClassName="font-poppins-medium"
            leftIcon={<Ionicons name="share-social" size={ms(13)} color={colors.primary} />}
            onPress={onShare}
          />
        </View>
      </View>

      {/* Placeholder art; swap for the Figma illustration when exported. */}
      <View style={{ width: art, height: art, alignItems: 'center', justifyContent: 'center' }} importantForAccessibility="no-hide-descendants">
        <View
          style={{
            position: 'absolute',
            width: art * 0.92,
            height: art * 0.92,
            borderRadius: art,
            backgroundColor: colors.card,
            opacity: 0.7,
          }}
        />
        <Ionicons name="people" size={art * 0.48} color={colors.accent} />
        <View
          style={{
            position: 'absolute',
            top: art * 0.08,
            right: art * 0.06,
            width: ms(30),
            height: ms(30),
            borderRadius: radii.sm,
            backgroundColor: colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="share-social" size={ms(16)} color={colors.textInverse} />
        </View>
        <Ionicons name="heart" size={art * 0.18} color={colors.primary} style={{ position: 'absolute', bottom: art * 0.1, left: art * 0.12 }} />
      </View>
    </View>
  );
}
