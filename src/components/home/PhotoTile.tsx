import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { PressableScale } from '@/components/ui/PressableScale';
import type { ProfileSummary } from '@/schemas/home';
import { useAppTheme } from '@/theme/useAppTheme';
import { profileImageSource } from '@/utils/image';

type PhotoTileProps = {
  profile: ProfileSummary;
  width: number;
  height: number;
  onPress: (profile: ProfileSummary) => void;
};

/** Small portrait with name + profession over a scrim (Recent Interactions). */
export function PhotoTile({ profile, width, height, onPress }: PhotoTileProps) {
  const { colors, radii, spacing } = useAppTheme();

  return (
    <PressableScale
      onPress={() => onPress(profile)}
      accessibilityRole="button"
      accessibilityLabel={`${profile.name}${profile.profession ? `, ${profile.profession}` : ''}`}
      style={{ width, height, borderRadius: radii.md, overflow: 'hidden', backgroundColor: colors.skeleton }}
    >
      <Image
        source={profileImageSource(profile.photo, profile.gender)}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        transition={250}
        recyclingKey={profile.id}
      />
      <LinearGradient
        colors={['transparent', colors.overlay]}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '50%' }}
      />
      <View style={{ position: 'absolute', left: spacing.sm, right: spacing.sm, bottom: spacing.sm }}>
        <AppText variant="captionMedium" color="textInverse" numberOfLines={1}>
          {profile.name}
        </AppText>
        {profile.profession ? (
          <AppText variant="overline" color="textInverse" numberOfLines={1} style={{ opacity: 0.85 }}>
            {profile.profession}
          </AppText>
        ) : null}
      </View>
    </PressableScale>
  );
}
