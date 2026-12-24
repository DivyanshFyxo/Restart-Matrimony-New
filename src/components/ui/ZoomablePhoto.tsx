import { Image } from "expo-image";
import { useEffect, type ComponentProps } from "react";
import { StyleSheet } from "react-native";
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useExclusiveGestures,
  useTapGesture,
  type NativeGesture,
} from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

const MAX_ZOOM = 5;
const DOUBLE_TAP_ZOOM = 2.5;
/** Drag further than this (or flick faster) to close the viewer. */
const DISMISS_DISTANCE = 120;
const DISMISS_VELOCITY = 900;
/** Finger movement allowed in a tap, so drags and pinches never count as one. */
const TAP_SLOP = 12;
const SPRING = { damping: 26, stiffness: 260, overshootClamping: true };

type ZoomablePhotoProps = {
  source: ComponentProps<typeof Image>["source"];
  width: number;
  height: number;
  label: string;
  /** False once another photo is shown; its zoom is then reset. */
  active: boolean;
  /** The pager around the photos, so pinching can start during a swipe. */
  pagerGesture: NativeGesture;
  /** False while a photo is zoomed, so dragging moves the photo instead. */
  pagerEnabled: SharedValue<boolean>;
  /** Vertical drag distance; the viewer fades its background with it. */
  dismissY: SharedValue<number>;
  onTap: () => void;
  onDismiss: () => void;
};

/**
 * One page of the photo viewer: pinch or double-tap to zoom, drag to look
 * around while zoomed, drag up or down to close.
 */
export function ZoomablePhoto({
  source,
  width,
  height,
  label,
  active,
  pagerGesture,
  pagerEnabled,
  dismissY,
  onTap,
  onDismiss,
}: ZoomablePhotoProps) {
  const scale = useSharedValue(1);
  // Offset of the photo's centre from the screen's centre.
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const dragY = useSharedValue(0);
  /** Width / height of the loaded picture. */
  const aspect = useSharedValue(width / height);
  const zoomed = useSharedValue(false);
  /** True once the current touch became a pinch, so it is not also a tap. */
  const pinched = useSharedValue(false);
  const notZoomed = useDerivedValue(() => !zoomed.get());

  const setZoomed = (value: boolean) => {
    "worklet";
    zoomed.set(value);
    pagerEnabled.set(!value);
  };

  useEffect(() => {
    if (active || !zoomed.get()) return;
    scale.set(1);
    x.set(0);
    y.set(0);
    zoomed.set(false);
    pagerEnabled.set(true);
  }, [active, pagerEnabled, scale, x, y, zoomed]);

  /** Furthest the photo may move at this zoom without showing a gap. */
  const limits = (zoom: number) => {
    "worklet";
    const fitted = Math.min(width, height * aspect.get());
    return {
      x: Math.max(0, (fitted * zoom - width) / 2),
      y: Math.max(0, ((fitted / aspect.get()) * zoom - height) / 2),
    };
  };

  const animateTo = (zoom: number, toX: number, toY: number) => {
    "worklet";
    const max = limits(zoom);
    scale.set(withSpring(zoom, SPRING));
    x.set(withSpring(Math.min(max.x, Math.max(-max.x, toX)), SPRING));
    y.set(withSpring(Math.min(max.y, Math.max(-max.y, toY)), SPRING));
    setZoomed(zoom > 1);
  };

  const settle = () => {
    "worklet";
    const zoom = Math.min(MAX_ZOOM, scale.get());
    // Treat an almost closed pinch as "back to normal".
    if (zoom < 1.05) animateTo(1, 0, 0);
    else animateTo(zoom, x.get(), y.get());
  };

  const pinch = usePinchGesture({
    simultaneousWith: pagerGesture,
    onActivate: () => {
      "worklet";
      pinched.set(true);
      pagerEnabled.set(false);
    },
    onUpdate: (event) => {
      "worklet";
      const from = scale.get();
      const to = Math.min(
        MAX_ZOOM * 1.2,
        Math.max(0.8, from * event.scaleChange),
      );
      const ratio = to / from;
      // Keep the point between the fingers still.
      const focalX = event.focalX - width / 2;
      const focalY = event.focalY - height / 2;
      scale.set(to);
      x.set(focalX - (focalX - x.get()) * ratio);
      y.set(focalY - (focalY - y.get()) * ratio);
    },
    onDeactivate: () => {
      "worklet";
      settle();
    },
  });

  const look = usePanGesture({
    enabled: zoomed,
    averageTouches: true,
    onUpdate: (event) => {
      "worklet";
      x.set(x.get() + event.changeX);
      y.set(y.get() + event.changeY);
    },
    onDeactivate: () => {
      "worklet";
      settle();
    },
  });

  const dismiss = usePanGesture({
    enabled: notZoomed,
    maxPointers: 1,
    activeOffsetY: [-14, 14],
    failOffsetX: [-14, 14],
    onUpdate: (event) => {
      "worklet";
      dragY.set(event.translationY);
      dismissY.set(event.translationY);
    },
    onDeactivate: (event) => {
      "worklet";
      const closing =
        !event.canceled &&
        (Math.abs(event.translationY) > DISMISS_DISTANCE ||
          Math.abs(event.velocityY) > DISMISS_VELOCITY);
      if (closing) {
        const direction = Math.sign(event.translationY) || 1;
        dragY.set(withTiming(direction * height, { duration: 200 }));
        dismissY.set(withTiming(direction * height, { duration: 200 }));
        scheduleOnRN(onDismiss);
      } else {
        dragY.set(withSpring(0, SPRING));
        dismissY.set(withSpring(0, SPRING));
      }
    },
  });

  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    maxDelay: 250,
    maxDistance: TAP_SLOP,
    onActivate: (event) => {
      "worklet";
      if (zoomed.get()) {
        animateTo(1, 0, 0);
        return;
      }
      // Zoom in on the tapped point.
      const tapX = event.x - width / 2;
      const tapY = event.y - height / 2;
      animateTo(
        DOUBLE_TAP_ZOOM,
        tapX * (1 - DOUBLE_TAP_ZOOM),
        tapY * (1 - DOUBLE_TAP_ZOOM),
      );
    },
  });

  const singleTap = useTapGesture({
    maxDistance: TAP_SLOP,
    maxDuration: 250,
    onBegin: () => {
      "worklet";
      pinched.set(false);
    },
    onActivate: () => {
      "worklet";
      if (!pinched.get()) scheduleOnRN(onTap);
    },
  });

  const taps = useExclusiveGestures(doubleTap, singleTap);
  const gesture = useSimultaneousGestures(pinch, look, dismiss, taps);

  const photoStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.get() },
      { translateY: y.get() + dragY.get() },
      { scale: scale.get() },
    ],
  }));

  return (
    <GestureDetector gesture={gesture}>
      {/* Stays still, so touch positions are always screen positions. */}
      <Animated.View
        collapsable={false}
        accessible
        accessibilityRole="image"
        accessibilityLabel={label}
        accessibilityHint="Double-tap or pinch to zoom"
        style={[styles.page, { width, height }]}
      >
        <Animated.View style={[{ width, height }, photoStyle]}>
          <Image
            source={source}
            style={StyleSheet.absoluteFill}
            contentFit="contain"
            transition={150}
            cachePolicy="memory-disk"
            // Keep full resolution so zooming in stays sharp.
            allowDownscaling={false}
            onLoad={({ source: loaded }) => {
              if (loaded.width > 0 && loaded.height > 0)
                aspect.set(loaded.width / loaded.height);
            }}
          />
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  page: { overflow: "hidden" },
});
