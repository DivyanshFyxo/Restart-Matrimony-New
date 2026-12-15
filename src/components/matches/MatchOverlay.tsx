import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';
import { PressableOpacity } from '@/components/ui/PressableOpacity';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { getInitials, type MatchProfile } from '@/components/matches/match.types';
import { useAppTheme } from '@/theme/useAppTheme';
import { lightImpactHaptic } from '@/utils/haptic';

type MatchOverlayProps = {
  profile: MatchProfile;
  /** Restart-meter compatibility with this profile, when already fetched. */
  compatibilityPercent?: number;
  onKeepSwiping: () => void;
  onMessages: () => void;
  onViewCompatibility?: () => void;
};

/** Celebration shown after a right swipe, with a shortcut into messages. */
export function MatchOverlay({
  profile,
  compatibilityPercent,
  onKeepSwiping,
  onMessages,
  onViewCompatibility,
}: MatchOverlayProps) {
  const { colors, spacing, radii, ms } = useAppTheme();

  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      style={[
        StyleSheet.absoluteFill,
        {
          zIndex: 100,
          alignItems: 'center',
          justifyContent: 'center',
          padding: spacing.xl,
          backgroundColor: 'rgba(12,8,18,0.75)',
        },
      ]}
    >
      <Animated.View
        entering={ZoomIn.delay(60).duration(300)}
        style={{
          width: '100%',
          maxWidth: ms(330),
          alignItems: 'center',
          gap: spacing.md,
          padding: spacing.xxl,
          borderRadius: radii.xxl,
          backgroundColor: colors.background,
        }}
      >
        {/* Celebration heart */}
        <View
          style={{
            width: ms(80),
            height: ms(80),
            borderRadius: ms(40),
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.primary,
            borderWidth: 2,
            borderColor: colors.textInverse,
            marginBottom: spacing.xs,
            shadowColor: colors.primary,
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.4,
            shadowRadius: 16,
            elevation: 12,
          }}
        >
          <Ionicons name="heart" size={ms(36)} color={colors.textInverse} />
        </View>

        <AppText variant="h1" style={{ fontWeight: '800', color: colors.primary, letterSpacing: -0.5 }}>
          It&apos;s a match!
        </AppText>
        <AppText color="textMuted" align="center" style={{ fontSize: ms(13), lineHeight: ms(20) }}>
          You liked {profile.name}. Say hello and start something real.
        </AppText>

        {compatibilityPercent !== undefined ? (
          <View
            accessibilityLabel={`Compatibility ${compatibilityPercent}%`}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.xs,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.xs,
              borderRadius: radii.pill,
              backgroundColor: colors.primarySoft,
            }}
          >
            <Ionicons name="pulse" size={ms(14)} color={colors.primary} />
            <AppText variant="captionMedium" style={{ fontSize: ms(12), fontWeight: '700', color: colors.primary }}>
              {compatibilityPercent}% Compatible
            </AppText>
          </View>
        ) : null}

        {/* Profile snapshot */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
            paddingVertical: spacing.sm,
            marginTop: spacing.xs,
            backgroundColor: colors.card,
            borderRadius: radii.lg,
            borderWidth: 1,
            borderColor: colors.cardBorder,
            paddingHorizontal: spacing.sm,
          }}
        >
          <View
            style={{
              width: ms(48),
              height: ms(48),
              borderRadius: ms(24),
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.primarySoft,
              borderWidth: 1,
              borderColor: colors.cardBorder,
            }}
          >
            <AppText style={{ color: colors.primary, fontSize: ms(16), fontWeight: '700' }}>
              {getInitials(profile.name)}
            </AppText>
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="bodyMedium" style={{ fontSize: ms(14), fontWeight: '700' }}>
              {profile.name}{profile.age > 0 ? `, ${profile.age}` : ''}
            </AppText>
            <AppText variant="caption" color="textMuted" style={{ fontSize: ms(11) }}>
              {[profile.profession, profile.city].filter(Boolean).join(' · ')}
            </AppText>
          </View>
        </View>

        <View style={{ width: '100%', marginTop: spacing.sm, gap: spacing.xs }}>
          <Button title="Go to Messages" size="md" onPress={onMessages} />
          {onViewCompatibility ? (
            <Button
              title="View Compatibility"
              variant="outline"
              size="md"
              onPress={onViewCompatibility}
            />
          ) : null}
          <PressableOpacity
            accessibilityRole="button"
            onPress={() => {
              lightImpactHaptic();
              onKeepSwiping();
            }}
            pressedOpacity={0.6}
            style={{ paddingVertical: spacing.sm, alignItems: 'center' }}
          >
            <AppText variant="captionMedium" color="primary" style={{ fontSize: ms(12), fontWeight: '600' }}>
              Keep swiping
            </AppText>
          </PressableOpacity>
        </View>
      </Animated.View>
    </Animated.View>
  );
}
