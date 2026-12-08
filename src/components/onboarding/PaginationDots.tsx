import { View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';

type PaginationDotsProps = {
  count: number;
  pageWidth: number;
  scrollX: SharedValue<number>;
  activeColor: string;
  inactiveColor: string;
};

const DOT = 6;
const ACTIVE_WIDTH = 28;

export function PaginationDots({ count, pageWidth, scrollX, activeColor, inactiveColor }: PaginationDotsProps) {
  return (
    <View className="flex-row items-center justify-center gap-1.5" pointerEvents="none">
      {Array.from({ length: count }, (_, i) => (
        <Dot
          key={i}
          index={i}
          pageWidth={pageWidth}
          scrollX={scrollX}
          activeColor={activeColor}
          inactiveColor={inactiveColor}
        />
      ))}
    </View>
  );
}

type DotProps = Omit<PaginationDotsProps, 'count'> & { index: number };

function Dot({ index, pageWidth, scrollX, activeColor, inactiveColor }: DotProps) {
  const style = useAnimatedStyle(() => {
    const input = [(index - 1) * pageWidth, index * pageWidth, (index + 1) * pageWidth];
    return {
      width: interpolate(scrollX.get(), input, [DOT, ACTIVE_WIDTH, DOT], Extrapolation.CLAMP),
      backgroundColor: interpolateColor(scrollX.get(), input, [inactiveColor, activeColor, inactiveColor]),
    };
  });

  return <Animated.View style={[{ height: DOT, borderRadius: DOT / 2 }, style]} />;
}
