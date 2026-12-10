import Ionicons from '@expo/vector-icons/Ionicons';
import { FlatList, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import type { IconName } from '@/components/ui/IconButton';
import { useAppTheme } from '@/theme/useAppTheme';

export type QuickAction = {
  id: string;
  title: string;
  description: string;
  icon: IconName;
  ctaLabel: string;
  onPress: () => void;
};

type QuickActionsProps = { actions: QuickAction[] };

/** Side-by-side nudges (verification, add photos). Hidden ones are filtered out by the screen. */
export function QuickActions({ actions }: QuickActionsProps) {
  const { colors, spacing, radii, ms, wp } = useAppTheme();
  const iconBox = ms(36);
  const cardW = Math.min(wp(46), ms(150));

  if (actions.length === 0) return null;

  return (
    <FlatList
      data={actions}
      keyExtractor={(a) => a.id}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md, paddingRight: spacing.lg }}
      renderItem={({ item }) => (
        <View style={{ width: cardW }}>
          <Card style={{ padding: spacing.md, gap: spacing.xs }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs }}>
              <AppText variant="captionMedium" style={{ flex: 1 }} numberOfLines={2}>
                {item.title}
              </AppText>
              <View
                style={{
                  width: iconBox,
                  height: iconBox,
                  borderRadius: radii.sm,
                  backgroundColor: colors.accentSoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name={item.icon} size={iconBox * 0.55} color={colors.accent} />
              </View>
            </View>
            <AppText variant="overline" color="textMuted" numberOfLines={3} style={{ flex: 1 }}>
              {item.description}
            </AppText>
            <View style={{ marginTop: spacing.xs }}>
              <Button title={item.ctaLabel} size="xs" shape="rounded" fullWidth={false} onPress={item.onPress} />
            </View>
          </Card>
        </View>
      )}
    />
  );
}
