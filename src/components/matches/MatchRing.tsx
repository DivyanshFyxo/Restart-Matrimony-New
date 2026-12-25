import { View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/useAppTheme";

/** Match score as a filled ring, readable over any photo. */
export function MatchRing({ percent }: { percent: number }) {
  const { colors, radii, ms } = useAppTheme();
  const value = Math.max(0, Math.min(100, Math.round(percent)));
  const size = ms(26);
  const stroke = ms(3.5);
  const radius = (size - stroke) / 2;
  const length = 2 * Math.PI * radius;

  return (
    <View
      accessible
      accessibilityLabel={`${value}% match`}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: ms(8),
        paddingLeft: ms(5),
        paddingRight: ms(13),
        paddingVertical: ms(5),
        borderRadius: radii.pill,
        backgroundColor: "rgba(19,15,26,0.6)",
      }}
    >
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="rgba(255,255,255,0.25)"
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.primary}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={[(length * value) / 100, length]}
          fill="none"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <AppText
        style={{
          color: "#FFFFFF",
          fontSize: ms(13),
          fontFamily: "Poppins_600SemiBold",
        }}
      >
        {value}% match
      </AppText>
    </View>
  );
}
