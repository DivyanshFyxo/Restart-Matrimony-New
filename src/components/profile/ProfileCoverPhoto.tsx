import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { PressableOpacity } from '@/components/ui/PressableOpacity';

import { AppText } from '@/components/ui/AppText';
import type { UserProfile } from '@/components/profile/profile.types';
import { useAppTheme } from '@/theme/useAppTheme';
import { profileImageSource } from '@/utils/image';

type ProfileCoverPhotoProps = {
  profile: UserProfile;
  onUpdatePhoto?: () => void;
};

export function ProfileCoverPhoto({ profile, onUpdatePhoto }: ProfileCoverPhotoProps) {
  const { spacing, radii, ms } = useAppTheme();
  const { width } = useWindowDimensions();
  const coverHeight = width * 0.78;
  const [activeSlide, setActiveSlide] = useState(0);

  const slides = profile.gallery.slice(0, 4);

  const handleScroll = (e: { nativeEvent: { contentOffset: { x: number } } }) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / width);
    setActiveSlide(index);
  };

  return (
    <View style={{ width, height: coverHeight }}>
      {/* Photo / gradient carousel — full bleed */}
      {/* Default cover when the member has no photos yet */}
      <Image
        source={profileImageSource(undefined, profile.gender)}
        contentFit="cover"
        style={StyleSheet.absoluteFill}
      />

      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScroll}
        scrollEventThrottle={16}
        style={{ flex: 1 }}
      >
        {slides.map((slide) => (
          <Image
            key={slide.id}
            source={profileImageSource(slide.uri)}
            contentFit="cover"
            style={{ width, height: coverHeight }}
            transition={180}
          />
        ))}
      </ScrollView>

      {/* Deep gradient overlay at bottom for text legibility */}
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.65)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: coverHeight * 0.42,
        }}
        pointerEvents="none"
      />

      {/* Marital status badge — top left */}
      <View
        style={{
          position: 'absolute',
          top: spacing.md,
          left: spacing.md,
          backgroundColor: 'rgba(0,0,0,0.42)',
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.xxs + 1,
          borderRadius: radii.pill,
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.3)',
        }}
      >
        <AppText style={{ fontFamily: 'Poppins_500Medium', fontSize: ms(11), color: '#fff' }}>
          {profile.maritalStatus}
        </AppText>
      </View>

      {/* Camera update button — top right */}
      <PressableOpacity
        onPress={onUpdatePhoto}
        accessibilityLabel="Update profile photo"
        pressedOpacity={0.65}
        style={{
          position: 'absolute',
          top: spacing.md,
          right: spacing.md,
          width: ms(36),
          height: ms(36),
          borderRadius: ms(18),
          backgroundColor: 'rgba(0,0,0,0.45)',
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.3)',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name="camera-outline" size={ms(17)} color="#fff" />
      </PressableOpacity>

      {/* Pagination dots — bottom center */}
      {slides.length > 1 && (
        <View
          style={{
            position: 'absolute',
            bottom: spacing.md,
            left: 0,
            right: 0,
            flexDirection: 'row',
            justifyContent: 'center',
            gap: spacing.xs,
          }}
          pointerEvents="none"
        >
          {slides.map((_, i) => (
            <View
              key={i}
              style={{
                width: i === activeSlide ? ms(18) : ms(5),
                height: ms(5),
                borderRadius: radii.pill,
                backgroundColor: i === activeSlide ? '#fff' : 'rgba(255,255,255,0.4)',
              }}
            />
          ))}
        </View>
      )}
    </View>
  );
}
