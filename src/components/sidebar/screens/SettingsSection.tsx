import React, { type ReactNode } from 'react';
import { View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { useAppTheme } from '@/theme/useAppTheme';

type Props = {
  title?: string;
  caption?: string;
  children: ReactNode;
};

/** iOS-style settings section: label above a rounded card with dividers between rows. */
export function SettingsSection({ title, caption, children }: Props) {
  const { colors, spacing, radii } = useAppTheme();

  const childArray = React.Children.toArray(children);

  return (
    <View style={{ gap: spacing.xs }}>
      {title ? (
        <AppText
          variant="overline"
          color="textMuted"
          style={{
            marginLeft: spacing.xs,
            letterSpacing: 1.1,
            textTransform: 'uppercase',
          }}
        >
          {title}
        </AppText>
      ) : null}
      {caption ? (
        <AppText
          variant="caption"
          color="textMuted"
          style={{ marginLeft: spacing.xs, marginTop: -spacing.xxs }}
        >
          {caption}
        </AppText>
      ) : null}

      <View
        style={{
          backgroundColor: colors.card,
          borderRadius: radii.xl,
          borderWidth: 1,
          borderColor: colors.cardBorder,
          overflow: 'hidden',
        }}
      >
        {childArray.map((child, index) => (
          <React.Fragment key={index}>
            {index > 0 && (
              <View
                style={{
                  height: 1,
                  backgroundColor: colors.cardBorder,
                  marginLeft: spacing.lg + 36 + spacing.sm,
                }}
              />
            )}
            {child}
          </React.Fragment>
        ))}
      </View>
    </View>
  );
}
