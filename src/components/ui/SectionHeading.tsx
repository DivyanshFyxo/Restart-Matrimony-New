import type { ReactNode } from 'react';
import { View } from 'react-native';

import { useAppTheme } from '@/theme/useAppTheme';

import { AppText } from './AppText';

type SectionHeadingProps = {
  /** Coloured lead word(s), e.g. "Perfect". */
  highlight?: string;
  title: string;
  icon?: ReactNode;
  right?: ReactNode;
  align?: 'left' | 'center';
};

/** "Perfect Matches For You" style heading: coral lead word + regular rest. */
export function SectionHeading({ highlight, title, icon, right, align = 'left' }: SectionHeadingProps) {
  const { spacing } = useAppTheme();
  const centered = align === 'center';

  return (
    <View
      style={{
        flexDirection: centered ? 'column' : 'row',
        alignItems: 'center',
        justifyContent: centered ? 'center' : 'space-between',
        gap: spacing.xs,
        marginBottom: spacing.md,
      }}
    >
      {icon}
      <AppText variant="h3" accessibilityRole="header" align={centered ? 'center' : 'left'}>
        {highlight ? <AppText variant="h3" color="primary">{`${highlight} `}</AppText> : null}
        {title}
      </AppText>
      {right}
    </View>
  );
}
