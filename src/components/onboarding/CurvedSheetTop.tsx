import Svg, { Path } from 'react-native-svg';

type CurvedSheetTopProps = {
  width: number;
  color: string;
};

export const CURVE_RATIO = 0.2;

export function CurvedSheetTop({ width, color }: CurvedSheetTopProps) {
  const sag = width * CURVE_RATIO;
  const r = (width * width) / 4 / (2 * sag) + sag / 2;
  const d = `M0 ${sag} A ${r} ${r} 0 0 1 ${width} ${sag} L ${width} ${sag + 1} L 0 ${sag + 1} Z`;
  return (
    <Svg width={width} height={sag + 1} pointerEvents="none">
      <Path d={d} fill={color} />
    </Svg>
  );
}
