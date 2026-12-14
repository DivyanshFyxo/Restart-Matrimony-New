import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { IconButton } from '@/components/ui/IconButton';
import { PressableScale } from '@/components/ui/PressableScale';
import type { ProfileSummary } from '@/schemas/home';
import { useAppTheme } from '@/theme/useAppTheme';
import { toImageSource } from '@/utils/image';

type FavoriteCardProps = {
  profile: ProfileSummary;
  width: number;
  onPress: (profile: ProfileSummary) => void;
  onToggleFavorite: (profile: ProfileSummary) => void;
};

export function FavoriteCard({ profile, width, onPress, onToggleFavorite }: FavoriteCardProps) {
  const { radii, spacing, scale, ms } = useAppTheme();
  const height = scale(220);

  return (
    <View style={{ width, height }}>
      <PressableScale
        onPress={() => onPress(profile)}
        accessibilityRole="button"
        accessibilityLabel={`${profile.name}${profile.age ? `, ${profile.age}` : ''}`}
        style={{
          width,
          height,
          borderRadius: radii.xl,
          overflow: 'hidden',
          backgroundColor: '#c8b6c8',
        }}
      >
        {/* Photo */}
        <Image
          source={toImageSource(profile.photo)}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={250}
          recyclingKey={profile.id}
        />

        {/* Deep cinematic gradient from bottom */}
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.25)', 'rgba(0,0,0,0.82)']}
          locations={[0.3, 0.6, 1]}
          style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '75%' }}
          pointerEvents="none"
        />

        {/* Match % badge — top left */}
        {profile.matchPercent !== undefined && (
          <View
            style={{
              position: 'absolute',
              top: spacing.sm,
              left: spacing.sm,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 3,
              backgroundColor: 'rgba(253,89,92,0.9)',
              paddingHorizontal: spacing.sm,
              paddingVertical: 3,
              borderRadius: radii.pill,
            }}
          >
            <Ionicons name="heart" size={ms(9)} color="#fff" />
            <AppText style={{ fontFamily: 'Poppins_700Bold', fontSize: ms(10), color: '#fff' }}>
              {profile.matchPercent}%
            </AppText>
          </View>
        )}

        {/* Bottom info */}
        <View
          style={{
            position: 'absolute',
            left: spacing.md,
            right: spacing.md,
            bottom: spacing.md,
            gap: 3,
          }}
        >
          {/* Name + age */}
          <AppText
            style={{
              fontFamily: 'Poppins_700Bold',
              fontSize: ms(16),
              color: '#fff',
              lineHeight: ms(21),
            }}
            numberOfLines={1}
          >
            {profile.name}{profile.age ? `, ${profile.age}` : ''}
          </AppText>

          {/* Chips row: profession / city / zodiac */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
            {profile.profession ? (
              <InfoChip label={profile.profession} icon="briefcase-outline" />
            ) : null}
            {profile.city ? (
              <InfoChip label={profile.city} icon="location-outline" />
            ) : null}
            {profile.zodiac && !profile.profession && !profile.city ? (
              <InfoChip label={profile.zodiac} />
            ) : null}
          </View>
        </View>
      </PressableScale>

      {/* Heart toggle — outside pressable to avoid nesting */}
      <IconButton
        icon={profile.isFavorite ? 'heart' : 'heart-outline'}
        tone="glass"
        size={28}
        accessibilityLabel={
          profile.isFavorite
            ? `Remove ${profile.name} from liked`
            : `Like ${profile.name}`
        }
        onPress={() => onToggleFavorite(profile)}
        style={{ position: 'absolute', top: spacing.sm, right: spacing.sm }}
      />
    </View>
  );
}

function InfoChip({ icon, label }: { icon?: React.ComponentProps<typeof Ionicons>['name']; label: string }) {
  const { ms } = useAppTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        backgroundColor: 'rgba(255,255,255,0.18)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.3)',
        paddingHorizontal: 7,
        paddingVertical: 3,
        borderRadius: 20,
      }}
    >
      {icon ? <Ionicons name={icon} size={ms(9)} color="rgba(255,255,255,0.9)" /> : null}
      <AppText style={{ fontSize: ms(10), color: '#fff', fontFamily: 'Poppins_500Medium' }}>
        {label}
      </AppText>
    </View>
  );
}
