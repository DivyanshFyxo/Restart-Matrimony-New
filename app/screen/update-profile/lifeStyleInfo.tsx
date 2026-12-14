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

export default function LifeStyleInfo() {
  const { spacing } = useAppTheme();
  const { data: profile } = useMyProfile();
  const updateProfile = useUpdateProfile();

  const dropdowns = useDropdownOptions(["diet", "habit"]);

  const [diet, setDiet] = useState("");
  const [smoke, setSmoke] = useState("");
  const [drink, setDrink] = useState("");
  const [pets, setPets] = useState("");

  const hydratedRef = useRef(false);
  useEffect(() => {
    if (!profile || hydratedRef.current) return;
    hydratedRef.current = true;
    setDiet(profile.diet ?? "");
    setSmoke(profile.smoke ?? "");
    setDrink(profile.drink ?? "");
    setPets(profile.pets ?? "");
  }, [profile]);

  const handleSave = async () => {
    const optional = (v: string) => (v.trim() ? v.trim() : undefined);
    try {
      await updateProfile.mutateAsync({
        diet: optional(diet),
        smoke: optional(smoke),
        drink: optional(drink),
        pets: optional(pets),
      });
      successNotificationHaptic();
    } catch (error) {
      notify(
        "Could not save lifestyle",
        error instanceof Error ? error.message : "Please try again.",
      );
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/profile");
  };

  return (
    <UpdateProfileShell
      title="Lifestyle"
      nextLoading={updateProfile.isPending}
      onCancel={() => router.back()}
      onSubmit={() => void handleSave()}
    >
      <View style={{ gap: spacing.lg }}>
        <SelectField
          label="Diet"
          value={diet}
          options={dropdowns.diet ?? []}
          onChange={(v) => setDiet(v as string)}
          placeholder="Select diet"
          icon="restaurant-outline"
        />

        <SelectField
          label="Smoking"
          value={smoke}
          options={dropdowns.habit ?? []}
          onChange={(v) => setSmoke(v as string)}
          placeholder="Select smoking habit"
          icon="flame-outline"
        />

        <SelectField
          label="Drinking"
          value={drink}
          options={dropdowns.habit ?? []}
          onChange={(v) => setDrink(v as string)}
          placeholder="Select drinking habit"
          icon="wine-outline"
        />
        {/* 
        <CustomInput
          label="Pets"
          value={pets}
          onChangeText={setPets}
          placeholder="e.g. Dog, Cat, None"
          icon="paw-outline"
        /> */}
      </View>
    </UpdateProfileShell>
  );
}
