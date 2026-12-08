import { Image } from 'expo-image';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

type ParallaxImageProps = {
  source: number;
  index: number;
  width: number;
  height: number;
  scrollX: SharedValue<number>;
};

/** Image travels slower than the page and eases its zoom, giving depth while swiping. */
const PARALLAX = 0.12;
const OVERSCAN = 1 + PARALLAX * 2;

export function ParallaxImage({ source, index, width, height, scrollX }: ParallaxImageProps) {
  const style = useAnimatedStyle(() => {
    const input = [(index - 1) * width, index * width, (index + 1) * width];
    return {
      transform: [
        { translateX: interpolate(scrollX.get(), input, [-width * PARALLAX, 0, width * PARALLAX], Extrapolation.CLAMP) },
        { scale: interpolate(scrollX.get(), input, [1.06, 1, 1.06], Extrapolation.CLAMP) },
      ],
    };
  });

  return (
    <Animated.View style={{ width, height, overflow: 'hidden', backgroundColor: "red" }}>
      <Animated.View style={[{ width: width * OVERSCAN, height, marginLeft: -width * PARALLAX }, style]}>
        <Image
          source={source}
          style={{ width: '100%', height: '100%' }}
          contentFit="cover"
          contentPosition="top"
          transition={250}
          priority={index === 0 ? 'high' : 'normal'}
          accessible={false}
        />
      </Animated.View>
    </Animated.View>
  );
}
