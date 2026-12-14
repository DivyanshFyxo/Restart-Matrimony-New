import { useMemo } from 'react';
import { View } from 'react-native';

import type { ProfileSummary } from '@/schemas/home';
import { useAppTheme } from '@/theme/useAppTheme';

import { MatchCard } from './MatchCard';

type MatchGridProps = {
  matches: ProfileSummary[];
  onPress: (profile: ProfileSummary) => void;
  onSendInterest: (profile: ProfileSummary) => Promise<boolean>;
};

/**
 * Two-column staggered grid. Home shows a short, server-ranked list, so plain Views are fine;
 * a full "all matches" screen should use a virtualised list instead.
 */
export function MatchGrid({ matches, onPress, onSendInterest }: MatchGridProps) {
  const { width, spacing } = useAppTheme();
  const gap = spacing.md;
  const columnWidth = (width - spacing.lg * 2 - gap) / 2;

  // Featured = highest match score, but only when it reaches 90%+ (first
  // listed wins ties). Below 90 no card gets the PERFECT MATCH label.
  const featuredId = useMemo(() => {
    if (matches.length === 0) return undefined;
    let best = matches[0] as ProfileSummary;
    for (const match of matches) {
      if ((match.matchPercent ?? -1) > (best.matchPercent ?? -1)) best = match;
    }
    return (best.matchPercent ?? 0) >= 90 ? best.id : undefined;
  }, [matches]);
  const columns = useMemo(() => {
    const left: ProfileSummary[] = [];
    const right: ProfileSummary[] = [];
    matches.forEach((m, i) => (i % 2 === 0 ? left : right).push(m));
    return [left, right];
  }, [matches]);

  return (
    <View style={{ flexDirection: 'row', gap, paddingHorizontal: spacing.lg }}>
      {columns.map((column, c) => (
        <View key={c} style={{ flex: 1, gap }}>
          {column.map((profile) => (
            <MatchCard
              key={profile.id}
              profile={profile}
              width={columnWidth}
              featured={profile.id === featuredId}
              onPress={onPress}
              onSendInterest={onSendInterest}
            />
          ))}
        </View>
      ))}
    </View>
  );
}
