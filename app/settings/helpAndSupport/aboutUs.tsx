import Constants from "expo-constants";
import { View } from "react-native";

import { FullLogo } from "@/components/brand/FullLogo";
import {
  DocFooter,
  DocIntro,
  DocSections,
  type DocSection,
} from "@/components/help/LegalDocument";
import { SettingsScreen } from "@/components/sidebar/screens";
import { AppText } from "@/components/ui/AppText";
import { SUPPORT } from "@/content/help";
import { useAppTheme } from "@/theme/useAppTheme";

const ABOUT_TAGLINE = "Love, the second time around.";

const ABOUT_INTRO =
  "Restart Matrimony is a matrimony app for second chances: divorced, widowed and separated people, single parents, and the families helping them look again.";

const ABOUT_FEATURES = ["Verified profiles", "Matchmaker AI", "Private by design"];

const ABOUT_SECTIONS: DocSection[] = [
  {
    title: "Built for stories with a few chapters",
    blocks: [
      {
        type: "p",
        text: "Nobody here has to explain their past twice. Profiles show relationship history, children and family setup up front, so every match starts on honest ground.",
      },
      {
        type: "bullets",
        items: [
          "Divorced, widowed or separated",
          "Single mothers and single fathers",
          "Parents searching for a son or daughter",
          "Siblings and cousins helping someone they love",
          "Open to all communities",
        ],
      },
    ],
  },
  {
    title: "How it works",
    blocks: [
      {
        type: "bullets",
        items: [
          "**Express your requirement:** chat with Matchmaker AI instead of filling a 40-field form. Type it or say it.",
          "**Swipe and select:** your AI-picked matches arrive as cards. Swipe right on the ones you like and send a chat request to the ones you want to know.",
          "**Chat, call, meet:** talk inside the app with messages, voice notes, voice calls and video calls. Meet when you are both ready.",
        ],
      },
    ],
  },
  {
    title: "Matchmaker AI",
    blocks: [
      {
        type: "p",
        text: "Our AI asks one gentle question at a time, from food habits to family type, and builds your profile as you talk. Every sensitive question has a \u201CPrefer not to say\u201D option, and parents can set up a profile for a son, daughter, sister or cousin.",
      },
    ],
  },
  {
    title: "Everyone is verified",
    blocks: [
      {
        type: "p",
        text: "A second chance needs trust. Every profile goes through three checks before it is shown as verified:",
      },
      {
        type: "bullets",
        items: [
          "**Face verification:** a short guided face scan.",
          "**ID verification:** Aadhaar, driving licence or another valid photo ID.",
          "**Address verification:** confirms you are who, and where, you say you are.",
        ],
      },
      {
        type: "p",
        text: "Reviews usually finish within 24 hours.",
      },
    ],
  },
  {
    title: "Your privacy, your pace",
    blocks: [
      {
        type: "p",
        text: "You choose what appears on your profile. Your ID documents and face scan are never shown to other members, and your phone number and email stay private. Messages and calls happen inside the app.",
      },
    ],
  },
  {
    title: "Free and Premium",
    blocks: [
      {
        type: "p",
        text: "Start free with Matchmaker AI, verification, daily matches and chat requests. Upgrade to Premium for an ad-free experience, unlimited swipes, chats and daily Matchmaker AI conversations, advanced AI customisation, early access to new features and priority support.",
      },
    ],
  },
];

const APP_VERSION = Constants.expoConfig?.version ?? "1.0.5";

function BrandHeader() {
  const { colors, spacing, radii, ms } = useAppTheme();
  const logoWidth = ms(196);

  return (
    <View
      style={{
        alignItems: "center",
        gap: spacing.xs,
        paddingTop: spacing.sm,
      }}
    >
      <FullLogo width={logoWidth} />

      <AppText
        variant="body"
        color="textMuted"
        align="center"
        style={{ marginTop: spacing.xs }}
      >
        {ABOUT_TAGLINE}
      </AppText>

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: spacing.xs,
          marginTop: spacing.sm,
        }}
      >
        {ABOUT_FEATURES.map((feature) => (
          <View
            key={feature}
            style={{
              paddingHorizontal: spacing.sm,
              paddingVertical: 3,
              borderRadius: radii.pill,
              backgroundColor: colors.primarySoft,
            }}
          >
            <AppText variant="caption" color="primary">
              {feature}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

export default function AboutScreen() {
  return (
    <SettingsScreen
      title="About us"
      subtitle="Our story and mission"
      menuId="help"
    >
      <BrandHeader />

      <DocIntro intro={ABOUT_INTRO} icon="heart-outline" />

      <DocSections sections={ABOUT_SECTIONS} />

      <DocFooter>
        <AppText variant="caption" color="textMuted">
          Version {APP_VERSION} · Made in India
        </AppText>
        <AppText variant="caption" color="textMuted">
          © {new Date().getFullYear()} {SUPPORT.legalName}
        </AppText>
      </DocFooter>
    </SettingsScreen>
  );
}
