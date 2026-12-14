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

export default function PhysicalInfo() {
  const { spacing } = useAppTheme();
  const { data: profile } = useMyProfile();
  const updateProfile = useUpdateProfile();

  const dropdowns = useDropdownOptions([
    "marital_status",
    "height",
    "blood_group",
  ]);

  const [maritalStatus, setMaritalStatus] = useState("");
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [healthInfo, setHealthInfo] = useState("");

  const hydratedRef = useRef(false);
  useEffect(() => {
    if (!profile || hydratedRef.current) return;
    hydratedRef.current = true;
    setMaritalStatus(profile.maritalStatus ?? "");
    setHeight(String(profile.height ?? profile.heightCm ?? ""));
    setWeight(profile.weight?.toString() ?? "");
    setBloodGroup(profile.bloodGroup ?? "");
    setHealthInfo(profile.healthInfo ?? "");
  }, [profile]);

  const handleSave = async () => {
    const optional = (v: string) => (v.trim() ? v.trim() : undefined);
    const weightNum = weight.trim() ? Number(weight.trim()) : undefined;
    try {
      await updateProfile.mutateAsync({
        maritalStatus: optional(maritalStatus),
        height: optional(height),
        weight: weightNum && !Number.isNaN(weightNum) ? weightNum : undefined,
        bloodGroup: optional(bloodGroup),
        healthInfo: optional(healthInfo),
      });
      successNotificationHaptic();
    } catch (error) {
      notify(
        "Could not save physical details",
        error instanceof Error ? error.message : "Please try again.",
      );
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/profile");
  };

  return (
    <UpdateProfileShell
      title="Physical details"
      nextLoading={updateProfile.isPending}
      onCancel={() => router.back()}
      onSubmit={() => void handleSave()}
    >
      <View style={{ gap: spacing.lg }}>
        <SelectField
          label="Marital status"
          value={maritalStatus}
          options={dropdowns.marital_status ?? []}
          onChange={(v) => setMaritalStatus(v as string)}
          placeholder="Select marital status"
          icon="diamond-outline"
        />

        <SelectField
          label="Height"
          value={height}
          options={dropdowns.height ?? []}
          onChange={(v) => setHeight(v as string)}
          placeholder="Select height"
          icon="resize-outline"
        />

        <CustomInput
          label="Weight (kg)"
          value={weight}
          onChangeText={setWeight}
          placeholder="e.g. 65"
          keyboardType="numeric"
          icon="barbell-outline"
        />

        <SelectField
          label="Blood group"
          value={bloodGroup}
          options={dropdowns.blood_group ?? []}
          onChange={(v) => setBloodGroup(v as string)}
          placeholder="Select blood group"
          icon="water-outline"
        />

        <CustomInput
          label="Health info"
          value={healthInfo}
          onChangeText={setHealthInfo}
          placeholder="Any health conditions or notes"
          icon="heart-outline"
        />
      </View>
    </UpdateProfileShell>
  );
}
