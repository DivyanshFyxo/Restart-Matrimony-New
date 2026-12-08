import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';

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
  const { colors, spacing, radii, ms } = useAppTheme();
  const iconBox = ms(36);

  if (actions.length === 0) return null;

  return (
    <View style={{ flexDirection: 'row', gap: spacing.md }}>
      {actions.map((action) => (
        <Card key={action.id} style={{ flex: 1, padding: spacing.md, gap: spacing.xs }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs }}>
            <AppText variant="captionMedium" style={{ flex: 1 }} numberOfLines={2}>
              {action.title}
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
              <Ionicons name={action.icon} size={iconBox * 0.55} color={colors.accent} />
            </View>
          </View>
          <AppText variant="overline" color="textMuted" numberOfLines={3} style={{ flex: 1 }}>
            {action.description}
          </AppText>
          <View style={{ marginTop: spacing.xs }}>
            <Button title={action.ctaLabel} size="xs" shape="rounded" fullWidth={false} onPress={action.onPress} />
          </View>
        </Card>
      ))}
    </View>
  );
}
