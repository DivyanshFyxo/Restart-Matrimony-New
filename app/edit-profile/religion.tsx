import { useEffect, useMemo, useRef, useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";

import {
  useDropdownGroup,
  useDropdownOptions,
} from "@/api/dropdown/useDropdown";
import { useMyProfile, useUpdateProfile } from "@/api/profile/hooks/useProfile";
import { EditProfileShell } from "@/components/editProfile";
import { CustomInput } from "@/components/ui/CustomInput";
import { SelectField } from "@/components/ui/SelectField";
import { TextArea } from "@/components/ui/TextArea";
import { useAppTheme } from "@/theme/useAppTheme";
import { successNotificationHaptic } from "@/utils/haptic";
import { notify } from "@/utils/notify";

const NEXT_ROUTE = "/edit-profile/career" as const;

export default function ReligionFamilyStep() {
  const { spacing } = useAppTheme();
  const params = useLocalSearchParams<{ source?: string }>();
  const { data: profile } = useMyProfile();
  const updateProfile = useUpdateProfile();

  const dropdowns = useDropdownOptions([
    "religion",
    "gothra",
    "zodiac",
    "family_type",
    "family_status",
  ]);
  // Caste options are grouped by religion in the dropdown API response.
  const casteGroups = useDropdownGroup("caste");

  // Every field of this step, declared explicitly on this page.
  const [religion, setReligion] = useState("");
  const [caste, setCaste] = useState("");
  const [subCaste, setSubCaste] = useState("");
  const [gothra, setGothra] = useState("");
  const [zodiac, setZodiac] = useState("");
  const [familyType, setFamilyType] = useState("");
  const [familyStatus, setFamilyStatus] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [motherOccupation, setMotherOccupation] = useState("");
  const [numberOfSiblings, setNumberOfSiblings] = useState("");
  const [aboutFamily, setAboutFamily] = useState("");

  // Prefill every field from the profile API as soon as it loads.
  const hydratedRef = useRef(false);
  useEffect(() => {
    if (!profile || hydratedRef.current) return;
    hydratedRef.current = true;
    setReligion(profile.religion ?? "");
    setCaste(profile.caste ?? "");
    setSubCaste(profile.subCaste ?? "");
    setGothra(profile.gothra ?? "");
    setZodiac(profile.zodiac ?? profile.starSign ?? "");
    setFamilyType(profile.familyType ?? "");
    setFamilyStatus(profile.familyStatus ?? "");
    setFatherName(profile.fatherName ?? "");
    setMotherOccupation(profile.motherOccupation ?? "");
    setNumberOfSiblings(
      profile.numberOfSiblings !== undefined
        ? String(profile.numberOfSiblings)
        : "",
    );
    setAboutFamily(profile.aboutFamily ?? "");
  }, [profile]);

  const casteOptions = useMemo(
    () => (religion ? (casteGroups[religion] ?? []) : []),
    [casteGroups, religion],
  );

  const handleReligionChange = (value: string | string[]) => {
    const next = value as string;
    setReligion(next);
    const group = casteGroups[next] ?? [];
    if (caste && !group.some((option) => option.value === caste)) setCaste("");
  };

  const handleSave = async () => {
    const optional = (value: string) =>
      value.trim() ? value.trim() : undefined;

    try {
      await updateProfile.mutateAsync({
        religion: optional(religion),
        caste: optional(caste),
        subCaste: optional(subCaste),
        gothra: optional(gothra),
        zodiac: optional(zodiac),
        starSign: optional(zodiac),
        familyType: optional(familyType),
        familyStatus: optional(familyStatus),
        fatherName: optional(fatherName),
        motherOccupation: optional(motherOccupation),
        numberOfSiblings: numberOfSiblings
          ? Number(numberOfSiblings)
          : undefined,
        aboutFamily: optional(aboutFamily),
      });
      successNotificationHaptic();
    } catch (error) {
      notify(
        "Could not save profile",
        error instanceof Error ? error.message : "Please try again.",
      );
      return;
    }

    if (params.source === "profile") router.replace("/(tabs)/profile");
    else router.push(NEXT_ROUTE);
  };

  return (
    <EditProfileShell
      stepIndex={1}
      totalSteps={5}
      icon="people-outline"
      title="Religion & Family"
      subtitle="Share your background and family details."
      nextLabel="Save & Continue"
      nextLoading={updateProfile.isPending}
      onBack={() => router.back()}
      onCancel={() => router.back()}
      onSkip={() => router.push(NEXT_ROUTE)}
      onNext={() => void handleSave()}
    >
      <View style={{ gap: spacing.lg }}>
        <SelectField
          label="Religion"
          value={religion}
          options={dropdowns.religion ?? []}
          onChange={handleReligionChange}
          placeholder="Select religion"
          icon="sunny-outline"
          searchable
        />

        <SelectField
          label="Caste"
          value={caste}
          options={casteOptions}
          onChange={(value) => setCaste(value as string)}
          placeholder={
            religion ? `Select caste (${religion})` : "Select a religion first"
          }
          icon="people-outline"
          disabled={!religion || casteOptions.length === 0}
          searchable
        />

        <CustomInput
          label="Sub-caste"
          value={subCaste}
          onChangeText={setSubCaste}
          placeholder="Your sub-caste (optional)"
          icon="people-outline"
        />

        <SelectField
          label="Gothra"
          value={gothra}
          options={dropdowns.gothra ?? []}
          onChange={(value) => setGothra(value as string)}
          placeholder="Select gothra"
          icon="book-outline"
          searchable
        />

        <SelectField
          label="Zodiac / Star sign"
          value={zodiac}
          options={dropdowns.zodiac ?? []}
          onChange={(value) => setZodiac(value as string)}
          placeholder="Select zodiac"
          icon="star-outline"
        />

        <SelectField
          label="Family type"
          value={familyType}
          options={dropdowns.family_type ?? []}
          onChange={(value) => setFamilyType(value as string)}
          placeholder="Select family type"
          icon="home-outline"
        />

        <SelectField
          label="Family status"
          value={familyStatus}
          options={dropdowns.family_status ?? []}
          onChange={(value) => setFamilyStatus(value as string)}
          placeholder="Select family status"
          icon="business-outline"
        />

        <CustomInput
          label="Father's name"
          value={fatherName}
          onChangeText={setFatherName}
          placeholder="Father's name"
          icon="person-outline"
          autoCapitalize="words"
        />

        <CustomInput
          label="Father's occupation"
          value={motherOccupation}
          onChangeText={setMotherOccupation}
          placeholder="Father's occupation"
          icon="briefcase-outline"
        />

        <CustomInput
          label="Number of siblings"
          value={numberOfSiblings}
          onChangeText={(text) =>
            setNumberOfSiblings(text.replace(/[^0-9]/g, ""))
          }
          placeholder="e.g. 2"
          icon="people-outline"
          keyboardType="number-pad"
          maxLength={2}
        />

        <TextArea
          label="About family"
          value={aboutFamily}
          onChangeText={setAboutFamily}
          placeholder="Tell us about your family..."
          maxLength={600}
          minRows={7}
          maxRows={12}
        />
      </View>
    </EditProfileShell>
  );
}
