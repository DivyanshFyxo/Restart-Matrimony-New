import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { useAppTheme } from '@/theme/useAppTheme';

type ProfileAboutProps = {
  about: string;
};

export function ProfileAbout({ about }: ProfileAboutProps) {
  const { colors, spacing, radii, ms } = useAppTheme();
  const [expanded, setExpanded] = useState(false);
  const isLong = about.length > 160;

  return (
    <View
      style={{
        marginHorizontal: spacing.lg,
        backgroundColor: colors.card,
        borderRadius: radii.xl,
        borderWidth: 1,
        borderColor: colors.cardBorder,
        padding: spacing.lg,
        gap: spacing.sm,
      }}
    >
      {/* Header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
        <View
          style={{
            width: ms(28),
            height: ms(28),
            borderRadius: ms(14),
            backgroundColor: '#FD595C18',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="person-outline" size={ms(14)} color="#FD595C" />
        </View>
        <AppText style={{ fontFamily: 'Poppins_600SemiBold', fontSize: ms(14), color: colors.text }}>
          About Me
        </AppText>
      </View>

      {/* Body text */}
      <AppText
        style={{
          fontFamily: 'Poppins_400Regular',
          fontSize: ms(13),
          color: colors.textMuted,
          lineHeight: ms(20),
        }}
        numberOfLines={expanded ? undefined : 4}
      >
        {about}
      </AppText>

      {isLong && (
        <Pressable onPress={() => setExpanded((v) => !v)}>
          <AppText
            style={{ fontFamily: 'Poppins_500Medium', fontSize: ms(12), color: '#FD595C' }}
          >
            {expanded ? 'Show less' : 'Read more'}
          </AppText>
        </Pressable>
      )}
    </View>
  );
}
