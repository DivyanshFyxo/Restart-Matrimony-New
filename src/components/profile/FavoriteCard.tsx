import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { IconButton, type IconName } from '@/components/ui/IconButton';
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

function Chip({ icon, label }: { icon?: IconName; label: string }) {
  const { colors, spacing, radii, ms } = useAppTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xxs,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xxs,
        borderRadius: radii.pill,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.55)',
        backgroundColor: 'rgba(255,255,255,0.12)',
      }}
    >
      {icon ? <Ionicons name={icon} size={ms(10)} color={colors.textInverse} /> : null}
      <AppText variant="overline" color="textInverse">
        {label}
      </AppText>
    </View>
  );
}

export function FavoriteCard({ profile, width, onPress, onToggleFavorite }: FavoriteCardProps) {
  const { colors, radii, spacing, scale } = useAppTheme();

  const height = scale(214);

  return (
    // Heart is a sibling of the card's pressable so buttons are never nested (web a11y).
    <View style={{ width, height }}>
      <PressableScale
        onPress={() => onPress(profile)}
        accessibilityRole="button"
        accessibilityLabel={`${profile.name}, ${profile.age}`}
        style={{ width, height, borderRadius: radii.md, overflow: 'hidden', backgroundColor: colors.skeleton }}
      >
        <Image
          source={toImageSource(profile.photo)}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={250}
          recyclingKey={profile.id}
        />
        <LinearGradient
          colors={['transparent', colors.overlay]}
          style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '50%' }}
        />
        <View
          style={{ position: 'absolute', left: spacing.sm, right: spacing.sm, bottom: spacing.sm, gap: spacing.xs }}
        >
          <AppText variant="h3" color="textInverse" numberOfLines={1}>
            {profile.name}
          </AppText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
            <Chip icon="person-outline" label={`${profile.age} yrs`} />
            {profile.zodiac ? <Chip label={profile.zodiac} /> : null}
          </View>
        </View>
      </PressableScale>
      <IconButton
        icon={profile.isFavorite ? 'heart' : 'heart-outline'}
        tone="glass"
        size={26}
        accessibilityLabel={
          profile.isFavorite ? `Remove ${profile.name} from favourites` : `Add ${profile.name} to favourites`
        }
        onPress={() => onToggleFavorite(profile)}
        style={{ position: 'absolute', top: spacing.sm, right: spacing.sm }}
      />
    </View>
  );
}
