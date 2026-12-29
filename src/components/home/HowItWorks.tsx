import { FlatList, View } from 'react-native';

import { AppIcon, type AppIconName } from '@/components/ui/AppIcon';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/SectionHeading';
import type { HowItWorksStep } from '@/schemas/home';
import { useAppTheme } from '@/theme/useAppTheme';

const STEP_ICONS: Record<HowItWorksStep['icon'], AppIconName> = {
  story: 'chat',
  matches: 'heart',
  moment: 'video',
};

type HowItWorksProps = { steps: HowItWorksStep[] };

export function HowItWorks({ steps }: HowItWorksProps) {
  const { spacing, scale, ms } = useAppTheme();
  const cardW = scale(196);

  if (steps.length === 0) return null;

  return (
    <View>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <SectionHeading title="How it works" />
      </View>
      <FlatList
        data={steps}
        keyExtractor={(s) => s.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.sm, paddingBottom: spacing.xs }}
        renderItem={({ item, index }) => {
          return (
            <Card style={{ width: cardW, gap: spacing.xs }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <AppIcon name={STEP_ICONS[item.icon]} size={ms(32)} />
                <AppText variant="overline" color="textMuted">{`Step ${index + 1}`}</AppText>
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
