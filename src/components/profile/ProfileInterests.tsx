import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import type { InterestItem } from '@/components/profile/profile.types';
import { useAppTheme } from '@/theme/useAppTheme';

type ProfileInterestsProps = {
  interests: InterestItem[];
};

const CHIP_PALETTES: { bg: string; text: string; border: string }[] = [
  { bg: '#FFF0F0', text: '#D94040', border: '#FFC0C0' },
  { bg: '#F3EEFF', text: '#7B2FBE', border: '#D6B8FF' },
  { bg: '#EEF7FF', text: '#1A6DC4', border: '#B4D9FF' },
  { bg: '#EFFDF5', text: '#1A8248', border: '#A8EFC8' },
  { bg: '#FFF8EC', text: '#B05A00', border: '#FFD98A' },
  { bg: '#FEF0FF', text: '#9B2FAC', border: '#EDB6FF' },
];

function InterestChip({ icon, label, palette }: InterestItem & { palette: (typeof CHIP_PALETTES)[number] }) {
  const { spacing, radii, ms } = useAppTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radii.pill,
        backgroundColor: palette.bg,
        borderWidth: 1,
        borderColor: palette.border,
      }}
    >
      <Ionicons name={icon} size={ms(14)} color={palette.text} />
      <AppText style={{ fontFamily: 'Poppins_500Medium', fontSize: ms(12), color: palette.text }}>
        {label}
      </AppText>
    </View>
  );
}

export function ProfileInterests({ interests }: ProfileInterestsProps) {
  const { colors, spacing, radii, ms } = useAppTheme();

  return (
    <View
      style={{
        marginHorizontal: spacing.lg,
        backgroundColor: colors.card,
        borderRadius: radii.xl,
        borderWidth: 1,
        borderColor: colors.cardBorder,
        padding: spacing.lg,
        gap: spacing.md,
      }}
    >
      {/* Header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
        <View
          style={{
            width: ms(28),
            height: ms(28),
            borderRadius: ms(14),
            backgroundColor: '#8944FF18',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="heart-outline" size={ms(14)} color="#8944FF" />
        </View>
        <AppText style={{ fontFamily: 'Poppins_600SemiBold', fontSize: ms(14), color: colors.text }}>
          Interests
        </AppText>
      </View>

      {/* Chips — wrap layout */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {interests.map((item, i) => (
          <InterestChip
            key={item.label}
            {...item}
            palette={CHIP_PALETTES[i % CHIP_PALETTES.length]!}
          />
        ))}
      </View>
    </View>
  );
}
