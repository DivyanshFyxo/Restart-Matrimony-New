import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useMemo } from "react";
import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useMyProfile } from "@/api/profile/hooks/useProfile";
import { ProgressRing } from "@/components/home/ProgressRing";
import { StrengthSectionRow } from "@/components/profile";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { IconButton } from "@/components/ui/IconButton";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAppTheme } from "@/theme/useAppTheme";
import { getDisplayName } from "@/utils/format";
import { selectionHaptic } from "@/utils/haptic";
import {
  computeProfileStrength,
  type ProfileSectionId,
} from "@/utils/profileStrength";

/** Overview of every profile section, with what is done and what is missing. */
export default function EditProfileHub() {
  const { colors, spacing, radii, ms } = useAppTheme();
  const { data: profile, isError, refetch } = useMyProfile();
  const strength = useMemo(() => computeProfileStrength(profile), [profile]);
  const { next, sections, percent } = strength;
  const left = sections.filter((section) => !section.complete).length;

  const open = (section: ProfileSectionId) => {
    selectionHaptic();
    router.push(`/edit-profile/${section}`);
  };

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/profile");
  };

  const card = {
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
  };
  const avatar = ms(56);

  const renderContent = () => {
    if (!profile && isError) {
      return (
        <EmptyState
          icon="cloud-offline-outline"
          title="Couldn't load your profile"
          message="Check your connection and try again."
          actionLabel="Try again"
          onAction={() => void refetch()}
        />
      );
    }
    if (!profile) {
      return (
        <>
          <Skeleton width="100%" height={ms(150)} radius={radii.xl} />
          <Skeleton width="100%" height={ms(420)} radius={radii.xl} />
        </>
      );
    }
    return (
      <>
        <View style={[card, { padding: spacing.lg, gap: spacing.lg }]}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
            {profile.profilePhoto ? (
              <Image
                source={{ uri: profile.profilePhoto }}
                style={{ width: avatar, height: avatar, borderRadius: avatar / 2 }}
                contentFit="cover"
              />
            ) : (
              <View
                style={{
                  width: avatar,
                  height: avatar,
                  borderRadius: avatar / 2,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: colors.primarySoft,
                }}
              >
                <Ionicons name="person" size={ms(26)} color={colors.primary} />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <AppText variant="h3" numberOfLines={1}>
                {getDisplayName(profile) || "Your profile"}
              </AppText>
              <AppText variant="caption" color="textMuted">
                {next
                  ? `${left} of ${sections.length} sections to finish`
                  : "Your profile is complete"}
              </AppText>
            </View>
            <ProgressRing value={percent} size={ms(58)} strokeWidth={ms(5)} />
          </View>
          {next ? (
            <Button
              title={`Continue with ${next.title}`}
              shape="pill"
              onPress={() => open(next.id)}
            />
          ) : null}
        </View>

        <View style={[card, { paddingHorizontal: spacing.lg, paddingVertical: spacing.xs }]}>
          {sections.map((section, index) => (
            <View
              key={section.id}
              style={{
                borderTopWidth: index === 0 ? 0 : 1,
                borderTopColor: colors.cardBorder,
              }}
            >
              <StrengthSectionRow
                section={section}
                onPress={() => open(section.id)}
              />
            </View>
          ))}
        </View>
      </>
    );
  };

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.sm,
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.sm,
          borderBottomWidth: 1,
          borderBottomColor: colors.cardBorder,
        }}
      >
        <IconButton
          icon="arrow-back"
          tone="ghost"
          size={40}
          accessibilityLabel="Go back"
          onPress={goBack}
        />
        <AppText variant="h3" accessibilityRole="header">
          Edit profile
        </AppText>
      </View>
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.surface }}
        contentContainerStyle={{
          gap: spacing.lg,
          padding: spacing.lg,
          paddingBottom: spacing.xxxl,
        }}
        showsVerticalScrollIndicator={false}
      >
        {renderContent()}
      </ScrollView>
    </SafeAreaView>
  );
}
