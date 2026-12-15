import Ionicons from "@expo/vector-icons/Ionicons";
import Constants from "expo-constants";
import { router, type Href } from "expo-router";
import { useMemo, useState } from "react";
import { View } from "react-native";
import { PressableOpacity } from "@/components/ui/PressableOpacity";

import { HelpSearch } from "@/components/help/HelpSearch";
import { DocFooter, InfoCard } from "@/components/help/LegalDocument";
import {
  SettingsRow,
  SettingsScreen,
  SettingsSection,
} from "@/components/sidebar/screens";
import { AppText } from "@/components/ui/AppText";
import type { IconName } from "@/components/ui/IconButton";
import { FAQ_ITEMS, searchFaqs, SUPPORT } from "@/content/help";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";

type HelpLink = {
  key: string;
  label: string;
  description: string;
  icon: IconName;
  iconBg: string;
  href: Href;
};

const GET_HELP: HelpLink[] = [
  {
    key: "faq",
    label: "Browse FAQ",
    description: "Answers to the questions people ask most",
    icon: "help-circle-outline",
    iconBg: "#FF9500",
    href: "/settings/helpAndSupport/faq",
  },
  {
    key: "contact",
    label: "Contact Support",
    description: "Email us — we usually reply within 24 hours",
    icon: "mail-outline",
    iconBg: "#5856D6",
    href: "/settings/helpAndSupport/contactSupport",
  },
];

const COMPANY_LINKS: HelpLink[] = [
  {
    key: "about",
    label: "About us",
    description: "Why we built a matrimony app for second chances",
    icon: "information-circle-outline",
    iconBg: "#007AFF",
    href: "/settings/helpAndSupport/aboutUs",
  },
];

const LEGAL_LINKS: HelpLink[] = [
  {
    key: "privacy",
    label: "Privacy Policy",
    description: "What we collect and how we protect it",
    icon: "shield-checkmark-outline",
    iconBg: "#5AC8FA",
    href: "/settings/helpAndSupport/privacyPolicy",
  },
  {
    key: "terms",
    label: "Terms of Service",
    description: "The rules for using Restart Matrimony",
    icon: "newspaper-outline",
    iconBg: "#30B0C7",
    href: "/settings/helpAndSupport/termsOfService",
  },
];

const APP_VERSION = Constants.expoConfig?.version ?? "1.0.5";

function LinkSection({
  title,
  caption,
  links,
}: {
  title?: string;
  caption?: string;
  links: HelpLink[];
}) {
  return (
    <SettingsSection title={title} caption={caption}>
      {links.map((item) => (
        <SettingsRow
          key={item.key}
          icon={item.icon}
          iconBg={item.iconBg}
          label={item.label}
          description={item.description}
          onPress={() => {
            selectionHaptic();
            router.push(item.href);
          }}
        />
      ))}
    </SettingsSection>
  );
}

function FaqSearchResults({ query }: { query: string }) {
  const { colors, spacing, radii, ms } = useAppTheme();
  const matches = useMemo(() => searchFaqs(query), [query]);
  const results = matches.slice(0, 5);

  const openFaq = (question?: string) => {
    selectionHaptic();

    const search = question ?? (matches.length > 0 ? query : undefined);

    if (search) {
      router.push({
        pathname: "/settings/helpAndSupport/faq",
        params: { q: search },
      });
      return;
    }

    router.push("/settings/helpAndSupport/faq");
  };

  return (
    <View style={{ gap: spacing.xs }}>
      <AppText
        variant="overline"
        color="textMuted"
        style={{
          marginLeft: spacing.xs,
          letterSpacing: 1.1,
          textTransform: "uppercase",
        }}
      >
        {matches.length === 1 ? "1 result" : `${matches.length} results`}
      </AppText>

      {results.length > 0 ? (
        <View
          style={{
            borderRadius: radii.xl,
            borderWidth: 1,
            borderColor: colors.cardBorder,
            backgroundColor: colors.card,
            overflow: "hidden",
          }}
        >
          {results.map((item, index) => (
            <PressableOpacity
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={item.question}
              onPress={() => openFaq(item.question)}
              pressedOpacity={0.65}
              style={{
                paddingHorizontal: spacing.lg,
                paddingVertical: spacing.md,
                borderTopWidth: index > 0 ? 1 : 0,
                borderTopColor: colors.cardBorder,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: spacing.sm,
                }}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="bodyMedium">{item.question}</AppText>
                  <AppText variant="caption" color="textMuted">
                    {item.category}
                  </AppText>
                </View>
                <Ionicons
                  name="arrow-forward-outline"
                  size={ms(16)}
                  color={colors.textMuted}
                />
              </View>
            </PressableOpacity>
          ))}
        </View>
      ) : (
        <InfoCard title="No match found" icon="search-outline">
          <AppText variant="body" color="textMuted">
            We couldn’t find an answer for “{query.trim()}”. Try a shorter word,
            or ask our support team directly.
          </AppText>
          <PressableOpacity
            accessibilityRole="button"
            onPress={() => {
              selectionHaptic();
              router.push("/settings/helpAndSupport/contactSupport");
            }}
            pressedOpacity={0.6}
            style={{
              alignSelf: "flex-start",
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              paddingVertical: spacing.xs,
            }}
          >
            <AppText variant="label" color="primary">
              Contact support
            </AppText>
            <Ionicons
              name="arrow-forward-outline"
              size={ms(14)}
              color={colors.primary}
            />
          </PressableOpacity>
        </InfoCard>
      )}

      {matches.length > results.length ? (
        <AppText
          variant="caption"
          color="textMuted"
          style={{ marginLeft: spacing.sm }}
        >
          Showing the first {results.length} matches. Open the FAQ to see the
          rest.
        </AppText>
      ) : null}

      <PressableOpacity
        accessibilityRole="button"
        onPress={() => openFaq()}
        pressedOpacity={0.6}
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
          paddingVertical: spacing.sm,
        }}
      >
        <AppText variant="label" color="primary">
          Browse all {FAQ_ITEMS.length} FAQs
        </AppText>
        <Ionicons
          name="arrow-forward-outline"
          size={ms(14)}
          color={colors.primary}
        />
      </PressableOpacity>
    </View>
  );
}

export default function HelpScreen() {
  const [query, setQuery] = useState("");
  const searching = query.trim().length > 0;

  return (
    <SettingsScreen
      title="Help & Support"
      subtitle="Answers, people and policies"
      menuId="help"
    >
      <HelpSearch value={query} onChangeText={setQuery} />
      <LinkSection title="About Restart Matrimony" links={COMPANY_LINKS} />

      {searching ? (
        <FaqSearchResults query={query} />
      ) : (
        <>
          <LinkSection title="Get help" links={GET_HELP} />

          <LinkSection title="Legal" links={LEGAL_LINKS} />
        </>
      )}

      <DocFooter>
        <AppText variant="caption" color="textMuted">
          We usually reply within 24 hours.
        </AppText>
        <AppText variant="caption" color="textMuted">
          {SUPPORT.legalName} · v{APP_VERSION}
        </AppText>
      </DocFooter>
    </SettingsScreen>
  );
}
