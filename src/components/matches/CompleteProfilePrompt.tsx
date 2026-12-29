import { ScrollView, View } from "react-native";

import { ProgressRing } from "@/components/home/ProgressRing";
import { StrengthSectionRow } from "@/components/profile/StrengthSectionRow";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { useAppTheme } from "@/theme/useAppTheme";
import {
  MIN_DISCOVER_STRENGTH,
  type ProfileSectionId,
  type ProfileStrength,
} from "@/utils/profileStrength";

type CompleteProfilePromptProps = {
  strength: ProfileStrength;
  /** The API refused to suggest anyone until more of the profile is filled in. */
  detailsMissing: boolean;
  /** Space kept free for the floating tab bar. */
  bottomInset: number;
  refreshing: boolean;
  onRefresh: () => void;
  onOpenSection: (section: ProfileSectionId) => void;
};

/** How many unfinished sections are listed. */
const MAX_SECTIONS = 3;

/** Shown on an empty Discover while the member's own profile is incomplete. */
export function CompleteProfilePrompt({
  strength,
  detailsMissing,
  bottomInset,
  refreshing,
  onRefresh,
  onOpenSection,
}: CompleteProfilePromptProps) {
  const { colors, spacing, radii, ms } = useAppTheme();
  const { percent, sections, next } = strength;
  const unfinished = sections
    .filter((section) => !section.complete)
    .slice(0, MAX_SECTIONS);

  return (
    <ScrollView
      style={{ flex: 1, width: "100%" }}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: "center",
        alignItems: "center",
        paddingTop: spacing.lg,
        paddingBottom: bottomInset,
      }}
    >
      <View style={{ width: "100%", maxWidth: ms(420), gap: spacing.lg }}>
        <View style={{ alignItems: "center", gap: spacing.sm }}>
          <ProgressRing value={percent} size={ms(92)} strokeWidth={ms(8)} />
          <AppText
            variant="h2"
            align="center"
            accessibilityRole="header"
            style={{ marginTop: spacing.xs }}
          >
            Complete your profile
          </AppText>
          <AppText
            color="textMuted"
            align="center"
            style={{ maxWidth: ms(310) }}
          >
            {detailsMissing
              ? "We need a few more details before we can show you matches. Start with one of these."
              : `There are no profiles to show yet. Reach ${MIN_DISCOVER_STRENGTH}% so we have enough to find people who suit you.`}
          </AppText>
        </View>

        <View
          style={{
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.xs,
            borderRadius: radii.xl,
            borderWidth: 1,
            borderColor: colors.cardBorder,
            backgroundColor: colors.card,
          }}
        >
          {unfinished.map((section) => (
            <StrengthSectionRow
              key={section.id}
              section={section}
              onPress={() => onOpenSection(section.id)}
            />
          ))}
        </View>

        <View style={{ gap: spacing.sm }}>
          <Button
            title="Complete profile"
            size="md"
            shape="pill"
            onPress={() => onOpenSection(next?.id ?? "basic")}
          />
          <Button
            title="Check again"
            variant="ghost"
            size="md"
            shape="pill"
            loading={refreshing}
            onPress={onRefresh}
          />
        </View>
      </View>
    </ScrollView>
  );
}
