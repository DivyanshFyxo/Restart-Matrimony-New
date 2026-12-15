import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";

import { useDropdownOptions } from "@/api/dropdown/useDropdown";
import { useMyProfile, useUpdateProfile } from "@/api/profile/hooks/useProfile";
import { CustomInput } from "@/components/ui/CustomInput";
import { SelectField } from "@/components/ui/SelectField";
import { useAppTheme } from "@/theme/useAppTheme";
import { successNotificationHaptic } from "@/utils/haptic";
import { notify } from "@/utils/notify";
import { UpdateProfileShell } from "./updateProfileShell";

export default function FamilyInfo() {
  const { spacing } = useAppTheme();
  const { data: profile } = useMyProfile();
  const updateProfile = useUpdateProfile();

  const dropdowns = useDropdownOptions(["family_type", "family_status"]);

  const [familyType, setFamilyType] = useState("");
  const [familyStatus, setFamilyStatus] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [motherOccupation, setMotherOccupation] = useState("");
  const [numberOfSiblings, setNumberOfSiblings] = useState("");
  const [aboutFamily, setAboutFamily] = useState("");

  const hydratedRef = useRef(false);
  useEffect(() => {
    if (!profile || hydratedRef.current) return;
    hydratedRef.current = true;
    setFamilyType(profile.familyType ?? "");
    setFamilyStatus(profile.familyStatus ?? "");
    setFatherName(profile.fatherName ?? "");
    setMotherOccupation(profile.motherOccupation ?? "");
    setNumberOfSiblings(
      profile.numberOfSiblings !== undefined &&
        profile.numberOfSiblings !== null
        ? String(profile.numberOfSiblings)
        : "",
    );
    setAboutFamily(profile.aboutFamily ?? "");
  }, [profile]);

  const handleSave = async () => {
    const optional = (v: string) => (v.trim() ? v.trim() : undefined);
    const siblingsNum = numberOfSiblings.trim()
      ? Number(numberOfSiblings.trim())
      : undefined;
    try {
      await updateProfile.mutateAsync({
        familyType: optional(familyType),
        familyStatus: optional(familyStatus),
        fatherName: optional(fatherName),
        motherOccupation: optional(motherOccupation),
        numberOfSiblings:
          siblingsNum !== undefined && !Number.isNaN(siblingsNum)
            ? siblingsNum
            : undefined,
        aboutFamily: optional(aboutFamily),
      });
      successNotificationHaptic();
      notify("Saved", "Your family details have been updated.");
    } catch (error) {
      notify(
        "Could not save family details",
        error instanceof Error ? error.message : "Please try again.",
      );
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/profile");
  };

  return (
    <UpdateProfileShell
      title="Family"
      nextLoading={updateProfile.isPending}
      onCancel={() => router.back()}
      onSubmit={() => void handleSave()}
    >
      <View style={{ gap: spacing.lg }}>
        <SelectField
          label="Family type"
          value={familyType}
          options={dropdowns.family_type ?? []}
          onChange={(v) => setFamilyType(v as string)}
          placeholder="Select family type"
          icon="home-outline"
        />

        <SelectField
          label="Family status"
          value={familyStatus}
          options={dropdowns.family_status ?? []}
          onChange={(v) => setFamilyStatus(v as string)}
          placeholder="Select family status"
          icon="ribbon-outline"
        />

        <CustomInput
          label="Father's name"
          value={fatherName}
          onChangeText={setFatherName}
          placeholder="Enter father's name"
          icon="man-outline"
        />

        <CustomInput
          label="Father's occupation"
          value={motherOccupation}
          onChangeText={setMotherOccupation}
          placeholder="e.g. Homemaker, Teacher"
          icon="briefcase-outline"
        />

        <CustomInput
          label="Number of siblings"
          value={numberOfSiblings}
          onChangeText={setNumberOfSiblings}
          placeholder="e.g. 2"
          keyboardType="numeric"
          icon="people-outline"
        />

        <CustomInput
          label="About family"
          value={aboutFamily}
          onChangeText={setAboutFamily}
          placeholder="Share a little about your family background"
          multiline
          numberOfLines={4}
          icon="chatbubble-outline"
        />
      </View>
    </UpdateProfileShell>
  );
}
