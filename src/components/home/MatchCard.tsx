import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { PressableScale } from '@/components/ui/PressableScale';
import type { ProfileSummary } from '@/schemas/home';
import { useAppTheme } from '@/theme/useAppTheme';
import { toImageSource } from '@/utils/image';

type MatchCardProps = {
  profile: ProfileSummary;
  width: number;
  featured?: boolean;
  onPress: (profile: ProfileSummary) => void;
  onSendInterest: (profile: ProfileSummary) => void;
};

export function MatchCard({ profile, width, featured = false, onPress, onSendInterest }: MatchCardProps) {
  const { colors, radii, spacing, ms, scale } = useAppTheme();
  const photoH = scale(220);
  const sendSize = ms(32);
  const subtitle = [profile.profession, profile.city].filter(Boolean).join(' · ');

  const inset = featured ? ms(3) : 0;

  return (
    <View style={{ width }}>
      <PressableScale
        onPress={() => onPress(profile)}
        accessibilityRole="button"
        accessibilityLabel={`${profile.name}${profile.age ? `, ${profile.age}` : ''}${profile.matchPercent !== undefined ? `, ${profile.matchPercent}% match` : ''}`}
        style={{
          width,
          borderRadius: radii.xl,
          overflow: 'hidden',
          backgroundColor: featured ? colors.primary : colors.skeleton,
          padding: inset,
        }}
      >
        <View style={{ height: photoH, borderRadius: featured ? radii.lg : radii.xl, overflow: 'hidden', backgroundColor: colors.skeleton }}>
          <Image
            source={toImageSource(profile.photo)}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={250}
            recyclingKey={profile.id}
          />

          {/* Gradient overlay */}
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.78)']}
            start={{ x: 0, y: 0.4 }}
            end={{ x: 0, y: 1 }}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />

          {/* Match % badge — top center */}
          {profile.matchPercent !== undefined ? (
            <View style={{ position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center' }}>
              <LinearGradient
                colors={featured ? ['#FD595C', '#FF8C8E'] : ['rgba(0,0,0,0.65)', 'rgba(0,0,0,0.45)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{
                  paddingHorizontal: spacing.md,
                  paddingVertical: spacing.xxs + 2,
                  borderBottomLeftRadius: radii.sm,
                  borderBottomRightRadius: radii.sm,
                }}
              >
                <AppText
                  style={{ fontFamily: 'Poppins_700Bold', fontSize: ms(11), color: '#fff', letterSpacing: 0.3 }}
                >
                  {profile.matchPercent === 100 ? '💯 Perfect Match' : `${profile.matchPercent}% Match`}
                </AppText>
              </LinearGradient>
            </View>
          ) : null}

          {/* Name + info at bottom */}
          <View
            style={{
              position: 'absolute',
              left: spacing.sm,
              right: spacing.sm + sendSize + spacing.xs,
              bottom: spacing.sm,
            }}
          >
            <AppText style={{ fontFamily: 'Poppins_700Bold', fontSize: ms(15), color: '#fff' }} numberOfLines={1}>
              {profile.name}{profile.age ? `, ${profile.age}` : ''}
            </AppText>
            {subtitle ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 }}>
                <Ionicons name="briefcase-outline" size={ms(10)} color="rgba(255,255,255,0.75)" />
                <AppText style={{ fontFamily: 'Poppins_400Regular', fontSize: ms(11), color: 'rgba(255,255,255,0.8)' }} numberOfLines={1}>
                  {subtitle}
                </AppText>
              </View>
            ) : null}
          </View>
        </View>

        {featured ? (
          <View style={{ paddingVertical: spacing.xs + 1, alignItems: 'center' }}>
            <AppText style={{ fontFamily: 'Poppins_600SemiBold', fontSize: ms(10), color: '#fff', letterSpacing: 0.8 }}>
              ✨ PERFECT MATCH
            </AppText>
          </View>
        ) : null}
      </PressableScale>

      {/* Send interest button */}
      <Pressable
        onPress={() => onSendInterest(profile)}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`Send interest to ${profile.name}`}
        style={({ pressed }) => ({
          position: 'absolute',
          top: inset + photoH - spacing.sm - sendSize,
          right: inset + spacing.sm,
          width: sendSize,
          height: sendSize,
          borderRadius: sendSize / 2,
          backgroundColor: '#FD595C',
          alignItems: 'center',
          justifyContent: 'center',
          transform: [{ scale: pressed ? 0.88 : 1 }],
          shadowColor: '#FD595C',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.5,
          shadowRadius: 6,
          elevation: 4,
        })}
      >
        <Ionicons name="paper-plane" size={sendSize * 0.5} color="#fff" />
      </Pressable>
    </View>
  );
}
