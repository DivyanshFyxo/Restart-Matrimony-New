import {View} from 'react-native';

import {AppText} from '@/components/ui/AppText';
import {useAppTheme} from '@/theme/useAppTheme';

/** Sticky divider that groups notifications by day. */
export function NotificationSectionHeader({
  title,
  count,
}: {
  title: string;
  count?: number;
}) {
  const {colors, spacing, ms} = useAppTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: colors.background,
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.md,
        paddingBottom: spacing.xs,
      }}
    >
      <AppText
        variant="overline"
        color="textMuted"
        style={{
          fontSize: ms(10),
          fontWeight: '600',
          letterSpacing: ms(0.6),
          textTransform: 'uppercase',
        }}
      >
        {title}
      </AppText>
      {count !== undefined && count > 0 ? (
        <View
          style={{
            minWidth: ms(20),
            height: ms(20),
            borderRadius: ms(10),
            paddingHorizontal: ms(5),
            backgroundColor: colors.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <AppText
            style={{
              color: colors.primary,
              fontSize: ms(10),
              lineHeight: ms(13),
              fontWeight: '700',
            }}
          >
            {count}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}
