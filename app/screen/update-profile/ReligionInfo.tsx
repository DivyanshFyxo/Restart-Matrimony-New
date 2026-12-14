import { useEffect, useMemo, useRef, useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";

import { useDropdownGroup, useDropdownOptions } from "@/api/dropdown/useDropdown";
import { useMyProfile, useUpdateProfile } from "@/api/profile/hooks/useProfile";
import { CustomInput } from "@/components/ui/CustomInput";
import { SelectField } from "@/components/ui/SelectField";
import { useAppTheme } from "@/theme/useAppTheme";
import { successNotificationHaptic } from "@/utils/haptic";
import { notify } from "@/utils/notify";
import { UpdateProfileShell } from "./updateProfileShell";

export default function ReligionInfo() {
  const { spacing } = useAppTheme();
  const { data: profile } = useMyProfile();
  const updateProfile = useUpdateProfile();

  const dropdowns = useDropdownOptions([
    "religion",
    "gothra",
    "zodiac",
  ]);
  const casteGroups = useDropdownGroup("caste");

  const [religion, setReligion] = useState("");
  const [caste, setCaste] = useState("");
  const [subCaste, setSubCaste] = useState("");
  const [gothra, setGothra] = useState("");
  const [zodiac, setZodiac] = useState("");
  const [motherTongue, setMotherTongue] = useState("");
  const [dosham, setDosham] = useState("");

  const casteOptions = useMemo(
    () => (religion ? (casteGroups[religion] ?? []) : []),
    [casteGroups, religion],
  );

  const hydratedRef = useRef(false);
  useEffect(() => {
    if (!profile || hydratedRef.current) return;
    hydratedRef.current = true;
    setReligion(profile.religion ?? "");
    setCaste(profile.caste ?? "");
    setSubCaste(profile.subCaste ?? "");
    setGothra(profile.gothra ?? "");
    setZodiac(profile.zodiac ?? profile.starSign ?? "");
    setMotherTongue(profile.motherTongue ?? "");
    setDosham(profile.dosham ?? "");
  }, [profile]);

  const handleSave = async () => {
    const optional = (v: string) => (v.trim() ? v.trim() : undefined);
    try {
      await updateProfile.mutateAsync({
        religion: optional(religion),
        caste: optional(caste),
        subCaste: optional(subCaste),
        gothra: optional(gothra),
        zodiac: optional(zodiac),
        motherTongue: optional(motherTongue),
        dosham: optional(dosham),
      });
      successNotificationHaptic();
    } catch (error) {
      notify(
        "Could not save religion & community",
        error instanceof Error ? error.message : "Please try again.",
      );
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/profile");
  };

  return (
    <UpdateProfileShell
      title="Religion & community"
      nextLoading={updateProfile.isPending}
      onCancel={() => router.back()}
      onSubmit={() => void handleSave()}
    >
      <View style={{ gap: spacing.lg }}>
        <SelectField
          label="Religion"
          value={religion}
          options={dropdowns.religion ?? []}
          onChange={(v) => {
            setReligion(v as string);
            setCaste("");
          }}
          placeholder="Select religion"
          icon="sparkles-outline"
        />

        <SelectField
          label="Caste"
          value={caste}
          options={casteOptions}
          onChange={(v) => setCaste(v as string)}
          placeholder={religion ? `Select caste (${religion})` : "Select a religion first"}
          icon="people-outline"
          disabled={!religion || casteOptions.length === 0}
        />

        <CustomInput
          label="Sub caste"
          value={subCaste}
          onChangeText={setSubCaste}
          placeholder="Enter sub caste"
          icon="people-circle-outline"
        />

        <SelectField
          label="Gothra"
          value={gothra}
          options={dropdowns.gothra ?? []}
          onChange={(v) => setGothra(v as string)}
          placeholder="Select gothra"
          icon="flower-outline"
        />

        <SelectField
          label="Zodiac"
          value={zodiac}
          options={dropdowns.zodiac ?? []}
          onChange={(v) => setZodiac(v as string)}
          placeholder="Select zodiac sign"
          icon="star-outline"
        />

        <CustomInput
          label="Mother tongue"
          value={motherTongue}
          onChangeText={setMotherTongue}
          placeholder="e.g. Hindi, Tamil, Telugu"
          icon="language-outline"
        />

        <CustomInput
          label="Dosham"
          value={dosham}
          onChangeText={setDosham}
          placeholder="e.g. No dosham, Chevvai dosham"
          icon="shield-outline"
        />
      </View>
    </UpdateProfileShell>
  );
}
