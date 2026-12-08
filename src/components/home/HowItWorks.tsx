import Ionicons from '@expo/vector-icons/Ionicons';
import { FlatList, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import type { IconName } from '@/components/ui/IconButton';
import { SectionHeading } from '@/components/ui/SectionHeading';
import type { HowItWorksStep } from '@/schemas/home';
import { useAppTheme } from '@/theme/useAppTheme';

const STEP_ICONS: Record<HowItWorksStep['icon'], { name: IconName; tone: 'accent' | 'primary' }> = {
  story: { name: 'chatbubbles', tone: 'accent' },
  matches: { name: 'heart-circle', tone: 'primary' },
  moment: { name: 'videocam', tone: 'accent' },
};

type HowItWorksProps = { steps: HowItWorksStep[] };

export function HowItWorks({ steps }: HowItWorksProps) {
  const { colors, spacing, radii, scale, ms } = useAppTheme();
  const cardW = scale(196);
  const iconBox = ms(30);

  if (steps.length === 0) return null;

  return (
    <View>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <SectionHeading
          align="center"
          highlight="How"
          title="it works?"
          icon={
            <View
              style={{
                width: ms(44),
                height: ms(44),
                borderRadius: ms(22),
                backgroundColor: colors.accentSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="bulb" size={ms(24)} color={colors.accent} />
            </View>
          }
        />
      </View>
      <FlatList
        data={steps}
        keyExtractor={(s) => s.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.sm, paddingBottom: spacing.xs }}
        renderItem={({ item, index }) => {
          const icon = STEP_ICONS[item.icon];
          const tint = icon.tone === 'accent' ? colors.accent : colors.primary;
          return (
            <Card style={{ width: cardW, gap: spacing.xs }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View
                  style={{
                    width: iconBox,
                    height: iconBox,
                    borderRadius: radii.sm,
                    backgroundColor: icon.tone === 'accent' ? colors.accentSoft : colors.primarySoft,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name={icon.name} size={iconBox * 0.56} color={tint} />
                </View>
                <AppText variant="overline" color="textMuted">{`0${index + 1}`}</AppText>
              </View>
              <AppText variant="bodyMedium">{item.title}</AppText>
              <AppText variant="caption" color="textMuted" numberOfLines={4}>
                {item.description}
              </AppText>
            </Card>
          );
        }}
      />
    </View>
  );
}
