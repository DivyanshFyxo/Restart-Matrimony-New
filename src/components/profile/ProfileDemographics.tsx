import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import type { DemographicItem } from '@/components/profile/profile.types';
import { useAppTheme } from '@/theme/useAppTheme';

type ProfileDemographicsProps = { items: DemographicItem[] };

function InfoRow({ icon, label, value, iconColor }: { icon: string; label: string; value: string; iconColor: string }) {
  const { colors, spacing, ms } = useAppTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingVertical: spacing.sm,
      }}
    >
      <View
        style={{
          width: ms(34),
          height: ms(34),
          borderRadius: ms(10),
          backgroundColor: iconColor + '18',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <Ionicons name={icon as never} size={ms(16)} color={iconColor} />
      </View>
      <View style={{ flex: 1 }}>
        <AppText style={{ fontFamily: 'Poppins_400Regular', fontSize: ms(11), color: colors.textMuted }}>
          {label}
        </AppText>
        <AppText style={{ fontFamily: 'Poppins_500Medium', fontSize: ms(13), color: colors.text }}>
          {value}
        </AppText>
      </View>
    </View>
  );
}

function SectionCard({
  title,
  iconName,
  iconColor,
  children,
}: {
  title: string;
  iconName: string;
  iconColor: string;
  children: React.ReactNode;
}) {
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
        gap: spacing.xs,
      }}
    >
      {/* Section header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginBottom: spacing.xs }}>
        <View
          style={{
            width: ms(28),
            height: ms(28),
            borderRadius: ms(14),
            backgroundColor: iconColor + '18',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name={iconName as never} size={ms(14)} color={iconColor} />
        </View>
        <AppText style={{ fontFamily: 'Poppins_600SemiBold', fontSize: ms(14), color: colors.text }}>
          {title}
        </AppText>
      </View>

      {/* Divider */}
      <View style={{ height: 1, backgroundColor: colors.cardBorder, marginBottom: spacing.xs }} />

      {children}
    </View>
  );
}

export function ProfileDemographics({ items }: ProfileDemographicsProps) {
  const [rel, kids, language, drinkSmoke, starSign, pets] = items;

  return (
    <View style={{ gap: 12 }}>
      {/* Personal lifestyle */}
      <SectionCard title="Lifestyle" iconName="leaf-outline" iconColor="#22C55E">
        {rel && <InfoRow icon="heart-outline" label="Relationship Status" value={rel.label} iconColor="#FD595C" />}
        {kids && <InfoRow icon="people-outline" label="Kids" value={kids.label} iconColor="#8944FF" />}
        {drinkSmoke && <InfoRow icon="ban-outline" label="Drink & Smoke" value={drinkSmoke.label} iconColor="#F97316" />}
        {language && <InfoRow icon="language-outline" label="Languages" value={language.label} iconColor="#0EA5E9" />}
      </SectionCard>

      {/* Personality */}
      <SectionCard title="Personality" iconName="sparkles-outline" iconColor="#8944FF">
        {starSign && <InfoRow icon="star-outline" label="Star Sign" value={starSign.label} iconColor="#EAB308" />}
        {pets && <InfoRow icon="paw-outline" label="Pets" value={pets.label} iconColor="#22C55E" />}
      </SectionCard>
    </View>
  );
}
