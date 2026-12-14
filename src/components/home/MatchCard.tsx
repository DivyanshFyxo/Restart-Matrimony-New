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

  return (
    <View style={{ width }}>
      {/* Featured glow border */}
      {featured && (
        <View
          style={{
            position: 'absolute',
            inset: -2,
            borderRadius: radii.xl + 2,
            overflow: 'hidden',
          }}
        >
          <LinearGradient
            colors={['#FD595C', '#FF9A58', '#FD595C']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        </View>
      )}

      <PressableScale
        onPress={() => onPress(profile)}
        accessibilityRole="button"
        accessibilityLabel={`${profile.name}${profile.age ? `, ${profile.age}` : ''}${profile.matchPercent !== undefined ? `, ${profile.matchPercent}% match` : ''}`}
        style={{
          width,
          borderRadius: radii.xl,
          overflow: 'hidden',
          backgroundColor: colors.skeleton,
          margin: featured ? 2 : 0,
        }}
      >
        {/* Photo */}
        <View style={{ height: photoH, backgroundColor: colors.skeleton }}>
          <Image
            source={toImageSource(profile.photo)}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={250}
            recyclingKey={profile.id}
          />

          {/* Cinematic gradient */}
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.18)', 'rgba(0,0,0,0.80)']}
            locations={[0.35, 0.6, 1]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />

          {/* Match % badge — top left */}
          {profile.matchPercent !== undefined && (
            <View
              style={{
                position: 'absolute',
                top: spacing.sm,
                left: spacing.sm,
              }}
            >
              {profile.matchPercent === 100 ? (
                <LinearGradient
                  colors={['#FD595C', '#FF8C8E']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 3,
                    paddingHorizontal: spacing.sm,
                    paddingVertical: 4,
                    borderRadius: radii.pill,
                  }}
                >
                  <AppText style={{ fontFamily: 'Poppins_700Bold', fontSize: ms(10), color: '#fff' }}>
                    💯 Perfect
                  </AppText>
                </LinearGradient>
              ) : (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 3,
                    backgroundColor: 'rgba(0,0,0,0.5)',
                    paddingHorizontal: spacing.sm,
                    paddingVertical: 4,
                    borderRadius: radii.pill,
                    borderWidth: 1,
                    borderColor: 'rgba(255,255,255,0.2)',
                  }}
                >
                  <Ionicons name="heart" size={ms(9)} color="#FD595C" />
                  <AppText style={{ fontFamily: 'Poppins_600SemiBold', fontSize: ms(10), color: '#fff' }}>
                    {profile.matchPercent}%
                  </AppText>
                </View>
              )}
            </View>
          )}

          {/* Bottom: name + subtitle */}
          <View
            style={{
              position: 'absolute',
              left: spacing.sm,
              right: spacing.sm + ms(36) + spacing.xs,
              bottom: spacing.sm,
              gap: 2,
            }}
          >
            <AppText
              style={{ fontFamily: 'Poppins_700Bold', fontSize: ms(15), color: '#fff', lineHeight: ms(20) }}
              numberOfLines={1}
            >
              {profile.name}{profile.age ? `, ${profile.age}` : ''}
            </AppText>
            {(profile.profession || profile.city) ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                <Ionicons
                  name={profile.profession ? 'briefcase-outline' : 'location-outline'}
                  size={ms(10)}
                  color="rgba(255,255,255,0.75)"
                />
                <AppText
                  style={{
                    fontFamily: 'Poppins_400Regular',
                    fontSize: ms(11),
                    color: 'rgba(255,255,255,0.8)',
                  }}
                  numberOfLines={1}
                >
                  {profile.profession ?? profile.city}
                </AppText>
              </View>
            ) : null}
          </View>

          {/* Send interest pill — bottom right */}
          <Pressable
            onPress={() => onSendInterest(profile)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`Send interest to ${profile.name}`}
            style={({ pressed }) => ({
              position: 'absolute',
              right: spacing.sm,
              bottom: spacing.sm,
              width: ms(36),
              height: ms(36),
              borderRadius: ms(18),
              backgroundColor: '#FD595C',
              alignItems: 'center',
              justifyContent: 'center',
              transform: [{ scale: pressed ? 0.88 : 1 }],
              shadowColor: '#FD595C',
              shadowOffset: { width: 0, height: 3 },
              shadowOpacity: 0.55,
              shadowRadius: 6,
              elevation: 5,
            })}
          >
            <Ionicons name="paper-plane" size={ms(16)} color="#fff" />
          </Pressable>
        </View>

        {/* Featured label strip */}
        {featured && (
          <LinearGradient
            colors={['#FD595C', '#FF8C8E']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{ paddingVertical: spacing.xs, alignItems: 'center' }}
          >
            <AppText
              style={{
                fontFamily: 'Poppins_700Bold',
                fontSize: ms(9),
                color: '#fff',
                letterSpacing: 1.2,
              }}
            >
              ✨ PERFECT MATCH
            </AppText>
          </LinearGradient>
        )}
      </PressableScale>
    </View>
  );
}
