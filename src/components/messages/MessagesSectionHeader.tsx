import {View} from 'react-native';

import {AppText} from '@/components/ui/AppText';
import {useAppTheme} from '@/theme/useAppTheme';

/** Lightweight sticky divider that groups conversations by day. */
export function MessagesSectionHeader({title}: {title: string}) {
  const {colors, spacing, ms} = useAppTheme();
  return (
    <View
      style={{
        backgroundColor: colors.background,
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.md,
        paddingBottom: spacing.xs,
      }}
    >
      <AppText
        variant="overline"
        color="textMuted"
        style={{fontSize: ms(10), fontWeight: '600', textTransform: 'uppercase'}}
      >
        {title}
      </AppText>
    </View>
  );
}
