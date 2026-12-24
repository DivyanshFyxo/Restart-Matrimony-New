import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { useEffect, useRef, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from "react-native";
import {
  GestureDetector,
  GestureHandlerRootView,
  useNativeGesture,
} from "react-native-gesture-handler";
import Animated, {
  FadeIn,
  FadeOut,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/AppText";
import { ZoomablePhoto } from "@/components/ui/ZoomablePhoto";
import { profileImageSource } from "@/utils/image";

type PhotoViewerProps = {
  visible: boolean;
  /** Image URLs, in display order. */
  photos: string[];
  /** Photo to open on. */
  initialIndex?: number;
  /** Used for the fallback avatar when a photo URL is empty. */
  gender?: string | null;
  onClose: () => void;
};

const THUMB = 52;
const THUMB_GAP = 8;

/**
 * Full-screen photo viewer: swipe left/right through the photos, pinch or
 * double-tap to zoom, swipe up/down or use the close button to leave.
 */
export function PhotoViewer({ visible, ...body }: PhotoViewerProps) {
  if (!visible) return null;
  // Mounted only while open, so it always starts on the tapped photo.
  return <ViewerModal {...body} />;
}

function ViewerModal({
  photos,
  initialIndex = 0,
  gender,
  onClose,
}: Omit<PhotoViewerProps, "visible">) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const pagerRef = useRef<ScrollViewInstance>(null);
  const thumbsRef = useRef<ScrollViewInstance>(null);

  const startIndex = Math.min(
    Math.max(initialIndex, 0),
    Math.max(photos.length - 1, 0),
  );
  const [index, setIndex] = useState(startIndex);
  const [controlsVisible, setControlsVisible] = useState(true);

  const pagerEnabled = useSharedValue(true);
  const pagerGesture = useNativeGesture({ enabled: pagerEnabled });
  const dismissY = useSharedValue(0);

  // Keep the current thumbnail in the middle of the strip.
  useEffect(() => {
    thumbsRef.current?.scrollTo({
      x: index * (THUMB + THUMB_GAP) - (width - THUMB) / 2,
      animated: true,
    });
  }, [index, width]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      Math.abs(dismissY.get()),
      [0, height / 2],
      [1, 0.2],
      "clamp",
    ),
  }));

  const onPageEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const page = Math.round(event.nativeEvent.contentOffset.x / width);
    setIndex(Math.min(Math.max(page, 0), photos.length - 1));
  };

  const goTo = (page: number) => {
    setIndex(page);
    pagerRef.current?.scrollTo({ x: page * width, animated: true });
  };

  if (photos.length === 0) return null;
  const hasMany = photos.length > 1;

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <StatusBar barStyle="light-content" />
      {/* A modal is its own native window, so gestures need a root in it. */}
      <GestureHandlerRootView style={styles.root}>
        <Animated.View style={[styles.backdrop, backdropStyle]} />

        <GestureDetector gesture={pagerGesture}>
          <ScrollView
            ref={pagerRef}
            horizontal
            pagingEnabled
            bounces={hasMany}
            showsHorizontalScrollIndicator={false}
            contentInsetAdjustmentBehavior="never"
            contentOffset={{ x: startIndex * width, y: 0 }}
            onMomentumScrollEnd={onPageEnd}
          >
            {photos.map((uri, i) => (
              <ZoomablePhoto
                key={`${uri}-${i}`}
                active={i === index}
                source={profileImageSource(uri, gender)}
                width={width}
                height={height}
                label={`Photo ${i + 1} of ${photos.length}`}
                pagerGesture={pagerGesture}
                pagerEnabled={pagerEnabled}
                dismissY={dismissY}
                onTap={() => setControlsVisible((shown) => !shown)}
                onDismiss={onClose}
              />
            ))}
          </ScrollView>
        </GestureDetector>

        {controlsVisible ? (
          <Animated.View
            entering={FadeIn.duration(150)}
            exiting={FadeOut.duration(150)}
            pointerEvents="box-none"
            style={[styles.top, { paddingTop: insets.top + 8 }]}
          >
            <View style={styles.side} />
            {hasMany ? (
              <AppText style={styles.counter}>
                {index + 1} / {photos.length}
              </AppText>
            ) : null}
            <View style={styles.side}>
              <Pressable
                onPress={onClose}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel="Close photo"
                style={styles.close}
              >
                <Ionicons name="close" size={22} color="#fff" />
              </Pressable>
            </View>
          </Animated.View>
        ) : null}

        {controlsVisible && hasMany ? (
          <Animated.View
            entering={FadeIn.duration(150)}
            exiting={FadeOut.duration(150)}
            pointerEvents="box-none"
            style={[styles.bottom, { paddingBottom: insets.bottom + 12 }]}
          >
            <ScrollView
              ref={thumbsRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.thumbs}
            >
              {photos.map((uri, i) => (
                <Pressable
                  key={`${uri}-${i}`}
                  onPress={() => goTo(i)}
                  accessibilityRole="button"
                  accessibilityLabel={`Show photo ${i + 1}`}
                  accessibilityState={{ selected: i === index }}
                  style={[styles.thumb, i === index && styles.thumbActive]}
                >
                  <Image
                    source={profileImageSource(uri, gender)}
                    style={StyleSheet.absoluteFill}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                  />
                </Pressable>
              ))}
            </ScrollView>
          </Animated.View>
        ) : null}
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: "#000" },
  top: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  side: { width: 40, height: 40 },
  close: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(40,40,40,0.75)",
  },
  counter: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "rgba(40,40,40,0.75)",
    color: "#fff",
    fontFamily: "Poppins_600SemiBold",
    fontSize: 13,
  },
  bottom: { position: "absolute", left: 0, right: 0, bottom: 0 },
  thumbs: {
    flexGrow: 1,
    justifyContent: "center",
    gap: THUMB_GAP,
    paddingHorizontal: 16,
  },
  thumb: {
    width: THUMB,
    height: THUMB,
    borderRadius: 12,
    overflow: "hidden",
    opacity: 0.55,
    backgroundColor: "#222",
  },
  thumbActive: { opacity: 1, borderWidth: 2, borderColor: "#fff" },
});
