import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, View, useWindowDimensions } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { EmptyState } from '@/components/ui/EmptyState';
import type { GalleryPhoto } from '@/components/profile/profile.types';
import { useAppTheme } from '@/theme/useAppTheme';

type ProfileGalleryProps = { photos: GalleryPhoto[] };

function PhotoTile({
  photo,
  width,
  height,
}: {
  photo: GalleryPhoto;
  width: number;
  height: number;
}) {
  const { radii, ms } = useAppTheme();
  return (
    <Pressable
      style={({ pressed }) => ({
        width,
        height,
        borderRadius: radii.lg,
        overflow: 'hidden',
        opacity: pressed ? 0.88 : 1,
      })}
    >
      {photo.uri ? (
        <Image source={{ uri: photo.uri }} contentFit="cover" style={{ flex: 1 }} transition={180} />
      ) : (
        <LinearGradient
          colors={photo.colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
        >
          <Ionicons name="person" size={ms(32)} color="rgba(255,255,255,0.22)" />
        </LinearGradient>
      )}
    </Pressable>
  );
}

export function ProfileGallery({ photos }: ProfileGalleryProps) {
  const { colors, spacing, radii, ms } = useAppTheme();
  const { width } = useWindowDimensions();
  const containerWidth = width - spacing.lg * 2 - spacing.lg * 2; // card padding
  const gap = spacing.sm;

  const bigTileWidth = (containerWidth - gap) / 2;
  const bigTileHeight = bigTileWidth * 1.15;

  const smallTileWidth = (containerWidth - gap * 2) / 3;
  const smallTileHeight = smallTileWidth * 1.2;

  const row1 = photos.slice(0, 2);
  const row2 = photos.slice(2, 5);

  return (
    <View
      style={{
        marginHorizontal: spacing.lg,
        marginTop: spacing.xl,
        backgroundColor: colors.card,
        borderRadius: radii.xl,
        borderWidth: 1,
        borderColor: colors.cardBorder,
        padding: spacing.lg,
        gap: spacing.md,
      }}
    >
      {/* Header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
          <View
            style={{
              width: ms(28),
              height: ms(28),
              borderRadius: ms(14),
              backgroundColor: '#0EA5E918',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="images-outline" size={ms(14)} color="#0EA5E9" />
          </View>
          <AppText style={{ fontFamily: 'Poppins_600SemiBold', fontSize: ms(14), color: colors.text }}>
            Gallery
          </AppText>
          <View
            style={{
              backgroundColor: '#0EA5E918',
              borderRadius: radii.pill,
              paddingHorizontal: 7,
              paddingVertical: 2,
            }}
          >
            <AppText style={{ fontFamily: 'Poppins_600SemiBold', fontSize: ms(10), color: '#0EA5E9' }}>
              {photos.length}
            </AppText>
          </View>
        </View>
        <Pressable style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
          <AppText style={{ fontFamily: 'Poppins_500Medium', fontSize: ms(12), color: colors.primary }}>
            Add +
          </AppText>
        </Pressable>
      </View>

      {/* Row 1 — 2 large equal tiles */}
      {row1.length > 0 && (
        <View style={{ flexDirection: 'row', gap }}>
          {row1.map((photo) => (
            <PhotoTile key={photo.id} photo={photo} width={bigTileWidth} height={bigTileHeight} />
          ))}
        </View>
      )}

      {/* Row 2 — 3 small tiles */}
      {row2.length > 0 && (
        <View style={{ flexDirection: 'row', gap }}>
          {row2.map((photo) => (
            <PhotoTile key={photo.id} photo={photo} width={smallTileWidth} height={smallTileHeight} />
          ))}
        </View>
      )}

      {photos.length === 0 && (
        <EmptyState compact icon="images-outline" title="No photos yet" message="Add photos to show your best self." />
      )}
    </View>
  );
}
