import { View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { useAppTheme } from '@/theme/useAppTheme';

/** More photos than this show as "3 / 12", so the pill never gets too wide. */
const MAX_DOTS = 8;

type PhotoDotsProps = {
  count: number;
  index: number;
};

/** Small glass pill that shows which photo of the gallery is open. */
export function PhotoDots({ count, index }: PhotoDotsProps) {
  const { ms } = useAppTheme();
  const height = ms(24);

  return (
    <View
      accessible
      accessibilityLabel={`Photo ${index + 1} of ${count}`}
      style={{
        height,
        flexDirection: 'row',
        alignItems: 'center',
        gap: ms(5),
        paddingHorizontal: ms(10),
      }}
    >
      <GlassSurface radius={height / 2} onPhoto />
      {count > MAX_DOTS ? (
        <AppText variant="caption" style={{ color: '#FFFFFF' }}>
          {index + 1} / {count}
        </AppText>
      ) : (
        Array.from({ length: count }, (_, i) => (
          <View
            key={i}
            style={{
              width: i === index ? ms(16) : ms(6),
              height: ms(6),
              borderRadius: ms(3),
              backgroundColor: i === index ? '#FFFFFF' : 'rgba(255,255,255,0.5)',
            }}
          />
        ))
      )}
    </View>
  );
}
