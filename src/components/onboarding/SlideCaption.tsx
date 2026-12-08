import { StyleSheet, Text } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

type SlideCaptionProps = {
  index: number;
  title: string;
  description: string;
  pageWidth: number;
  scrollX: SharedValue<number>;
};

/** Captions are stacked and cross-fade/slide with the swipe instead of scrolling away. */
export function SlideCaption({ index, title, description, pageWidth, scrollX }: SlideCaptionProps) {
  const style = useAnimatedStyle(() => {
    const input = [(index - 1) * pageWidth, index * pageWidth, (index + 1) * pageWidth];
    const x = scrollX.get();
    return {
      opacity: interpolate(x, [(index - 0.6) * pageWidth, index * pageWidth, (index + 0.6) * pageWidth], [0, 1, 0], Extrapolation.CLAMP),
      transform: [{ translateX: interpolate(x, input, [60, 0, -60], Extrapolation.CLAMP) }],
    };
  });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { alignItems: 'center' }, style]}>
      <Text
        className="text-center font-poppins-semibold text-[20px] leading-7 text-ink dark:text-night-text"
        accessibilityRole="header"
      >
        {title}
      </Text>
      <Text className="mt-2.5 text-center font-poppins text-[13.5px] leading-[22px] text-ink-muted dark:text-night-muted">
        {description}
      </Text>
    </Animated.View>
  );
}
