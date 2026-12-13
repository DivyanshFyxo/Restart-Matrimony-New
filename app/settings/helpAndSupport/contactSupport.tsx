import Ionicons from "@expo/vector-icons/Ionicons";
import { Linking, View } from "react-native";

import { DocBullets, InfoCard } from "@/components/help/LegalDocument";
import {
  SettingsRow,
  SettingsScreen,
  SettingsSection,
} from "@/components/sidebar/screens";
import { AppText } from "@/components/ui/AppText";
import { SUPPORT } from "@/content/help";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";

const openUrl = (url: string) => {
  selectionHaptic();
  void Linking.openURL(url).catch(() => {});
};

const emailSupport = (subject: string) =>
  openUrl(
    `mailto:${SUPPORT.supportEmail}?subject=${encodeURIComponent(subject)}`,
  );

export default function ContactScreen() {
  const { colors, spacing, radii, ms } = useAppTheme();

  return (
    <SettingsScreen
      title="Contact Support"
      subtitle="We usually reply within 24 hours"
      menuId="help"
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-start",
          gap: spacing.sm,
          padding: spacing.lg,
          borderRadius: radii.xl,
          borderWidth: 1,
          borderColor: colors.cardBorder,
          backgroundColor: colors.accentSoft,
        }}
      >
        <View
          style={{
            width: ms(36),
            height: ms(36),
            borderRadius: radii.md,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: colors.card,
          }}
        >
          <Ionicons
            name="chatbubbles-outline"
            size={ms(18)}
            color={colors.accent}
          />
        </View>

        <View style={{ flex: 1, gap: spacing.xxs }}>
          <AppText variant="bodyMedium">Tell us what happened</AppText>
          <AppText variant="caption" color="textMuted">
            Write from your registered email address and include your registered
            mobile number. Screenshots help us fix things faster.
          </AppText>
        </View>
      </View>

      <SettingsSection title="Get in touch">
        <SettingsRow
          icon="mail-outline"
          iconBg="#5856D6"
          label="Email support"
          description={SUPPORT.supportEmail}
          onPress={() => emailSupport("Restart Matrimony support")}
        />
        <SettingsRow
          icon="globe-outline"
          iconBg="#007AFF"
          label="Website"
          description="restartmatrimony.com"
          onPress={() => openUrl(SUPPORT.website)}
        />
      </SettingsSection>

      {/* <SettingsSection
        title="Complaints"
        caption="We acknowledge complaints within 24 hours and aim to resolve them within 15 days."
      >
        <SettingsRow
          icon="shield-checkmark-outline"
          iconBg="#30B0C7"
          label="Grievance Officer"
          description={`${SUPPORT.grievanceEmail} · complaints and privacy requests`}
          onPress={() => emailSupport("Grievance complaint")}
        />
      </SettingsSection> */}

      {/* <InfoCard title="Registered office" icon="business-outline">
        <AppText variant="body" color="textMuted">
          {SUPPORT.legalName}
        </AppText>
        <AppText variant="body" color="textMuted">
          {SUPPORT.address}
        </AppText>
      </InfoCard> */}

      <InfoCard title="Before you write" icon="create-outline">
        <DocBullets
          items={[
            "Use the email address registered with your account.",
            "Include your registered mobile number and a screenshot, if it helps explain the issue.",
            "**Never share your password, OTP or payment details** — our team will never ask for them.",
          ]}
        />
      </InfoCard>

      <InfoCard title="Reporting a member" icon="shield-outline">
        <AppText variant="body" color="textMuted">
          Open the member’s profile or chat and choose Report or Block. Our team
          reviews every report. If someone threatens you or asks for money, stop
          the conversation and contact support right away.
        </AppText>
      </InfoCard>
    </SettingsScreen>
  );
}
