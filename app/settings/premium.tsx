import Ionicons from "@expo/vector-icons/Ionicons";
import { router, type Href } from "expo-router";
import { View } from "react-native";

import { useMyProfile } from "@/api/profile/hooks/useProfile";
import { SettingsScreen } from "@/components/sidebar/screens";
import { AppIcon } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Doodle } from "@/components/ui/Doodle";
import { PressableOpacity } from "@/components/ui/PressableOpacity";
import {
  FREE_FEATURES,
  PREMIUM_FEATURES,
  PREMIUM_ON_SALE,
  PREMIUM_PERIOD,
  PREMIUM_PRICE,
} from "@/content/plans";
import { useAppTheme } from "@/theme/useAppTheme";
import { comingSoon } from "@/utils/notify";

const PLUM = "#2E1F3F";

const LINKS: { label: string; href: Href }[] = [
  { label: "Questions", href: "/settings/helpAndSupport/faq" },
  { label: "Terms", href: "/settings/helpAndSupport/termsOfService" },
  { label: "Contact us", href: "/settings/helpAndSupport/contactSupport" },
];

function CurrentPlanTag({ color, background }: { color: string; background: string }) {
  const { spacing, radii } = useAppTheme();
  return (
    <View
      style={{
        alignSelf: "flex-start",
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xxs,
        borderRadius: radii.pill,
        backgroundColor: background,
      }}
    >
      <AppText variant="captionMedium" style={{ color }}>
        Your plan
      </AppText>
    </View>
  );
}

/** Free and Premium side by side: price, what is included, small print. */
export default function PremiumScreen() {
  const { colors, spacing, radii, ms, isDark } = useAppTheme();
  const { data: profile } = useMyProfile();
  // Unknown until the profile loads, so neither plan is marked too early.
  const plan = profile ? (profile.plan ?? "free") : undefined;
  const isPremium = plan === "premium";

  const card = {
    gap: spacing.lg,
    padding: spacing.lg,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
  } as const;

  return (
    <SettingsScreen title="Premium" subtitle="Compare the two plans">
      <View
        style={{
          gap: spacing.lg,
          padding: spacing.lg,
          borderRadius: radii.xl,
          backgroundColor: isDark ? colors.accentSoft : PLUM,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
          <View style={{ flex: 1, gap: spacing.xs }}>
            {isPremium ? <CurrentPlanTag color={PLUM} background="#FFD36B" /> : null}
            <AppText variant="h2" color="textInverse" accessibilityRole="header">
              Restart Matrimony Premium
            </AppText>
            <View style={{ flexDirection: "row", alignItems: "baseline", flexWrap: "wrap" }}>
              <AppText variant="display" style={{ color: "#FFD36B" }}>
                {PREMIUM_PRICE}
              </AppText>
              <AppText color="textInverse"> a {PREMIUM_PERIOD}</AppText>
            </View>
          </View>
          <Doodle name="rings" width={ms(92)} />
        </View>

        {plan === "free" ? (
          <View style={{ gap: spacing.sm }}>
            <Button
              title={PREMIUM_ON_SALE ? "Get Premium" : "Opening soon"}
              shape="pill"
              disabled={!PREMIUM_ON_SALE}
              onPress={() => comingSoon("Premium")}
            />
            {!PREMIUM_ON_SALE ? (
              <AppText variant="caption" color="textInverse" align="center">
                You can{"\u2019"}t buy Premium just yet. We are still setting up payments.
              </AppText>
            ) : null}
          </View>
        ) : null}
      </View>

      <View style={card}>
        <AppText variant="h3" accessibilityRole="header">
          What Premium adds
        </AppText>
        {PREMIUM_FEATURES.map((feature) => (
          <View
            key={feature.title}
            style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}
          >
            <View
              style={{
                width: ms(44),
                height: ms(44),
                alignItems: "center",
                justifyContent: "center",
                borderRadius: radii.md,
                backgroundColor: isDark ? colors.primarySoft : "#FFE8DF",
              }}
            >
              <AppIcon name={feature.icon} size={ms(25)} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="bodyMedium">{feature.title}</AppText>
              <AppText variant="caption" color="textMuted">
                {feature.description}
              </AppText>
            </View>
          </View>
        ))}
      </View>

      <View style={card}>
        <View style={{ gap: spacing.xs }}>
          {plan === "free" ? (
            <CurrentPlanTag color={colors.text} background={colors.skeleton} />
          ) : null}
          <AppText variant="h3" accessibilityRole="header">
            Free
          </AppText>
          <AppText color="textMuted">Costs nothing, and includes:</AppText>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: spacing.md }}>
          {FREE_FEATURES.map((label) => (
            <View
              key={label}
              style={{
                width: "50%",
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.sm,
                paddingRight: spacing.sm,
              }}
            >
              <Ionicons name="checkmark" size={ms(18)} color={colors.primary} />
              <AppText style={{ flex: 1 }}>{label}</AppText>
            </View>
          ))}
        </View>
      </View>

      <AppText variant="caption" color="textMuted" align="center">
        Premium renews every {PREMIUM_PERIOD} until you cancel. The price includes
        taxes unless we say otherwise.
      </AppText>
      <View style={{ flexDirection: "row", justifyContent: "center", gap: spacing.lg }}>
        {LINKS.map((link) => (
          <PressableOpacity
            key={link.label}
            accessibilityRole="link"
            onPress={() => router.push(link.href)}
            style={{ paddingVertical: spacing.sm }}
          >
            <AppText variant="label" color="primary">
              {link.label}
            </AppText>
          </PressableOpacity>
        ))}
      </View>
    </SettingsScreen>
  );
}
