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

export default function CareerLocationInfo() {
  const { spacing } = useAppTheme();
  const { data: profile } = useMyProfile();
  const updateProfile = useUpdateProfile();

  const dropdowns = useDropdownOptions([
    "highest_education",
    "employed_in",
    "occupation",
    "annual_income",
    "country",
    "state",
  ]);
  const cityGroups = useDropdownGroup("city");

  const [highestEducation, setHighestEducation] = useState("");
  const [college, setCollege] = useState("");
  const [employedIn, setEmployedIn] = useState("");
  const [occupation, setOccupation] = useState("");
  const [organization, setOrganization] = useState("");
  const [annualIncome, setAnnualIncome] = useState("");
  const [country, setCountry] = useState("");
  const [state, setState] = useState("");
  const [city, setCity] = useState("");
  const [nativePlace, setNativePlace] = useState("");

  const cityOptions = useMemo(
    () => (state ? (cityGroups[state] ?? []) : []),
    [cityGroups, state],
  );

  const hydratedRef = useRef(false);
  useEffect(() => {
    if (!profile || hydratedRef.current) return;
    hydratedRef.current = true;
    setHighestEducation(profile.highestEducation ?? profile.education ?? "");
    setCollege(profile.college ?? "");
    setEmployedIn(profile.employedIn ?? "");
    setOccupation(profile.occupation ?? "");
    setOrganization(profile.organization ?? "");
    setAnnualIncome(
      profile.annualIncomeAmount?.toString() ?? profile.annualIncome?.toString() ?? "",
    );
    setCountry(profile.country ?? "");
    setState(profile.state ?? "");
    setCity(profile.city ?? "");
    setNativePlace(profile.nativePlace ?? "");
  }, [profile]);

  const handleSave = async () => {
    const optional = (v: string) => (v.trim() ? v.trim() : undefined);
    try {
      await updateProfile.mutateAsync({
        highestEducation: optional(highestEducation),
        college: optional(college),
        employedIn: optional(employedIn),
        occupation: optional(occupation),
        organization: optional(organization),
        annualIncome: optional(annualIncome),
        country: optional(country),
        state: optional(state),
        city: optional(city),
        nativePlace: optional(nativePlace),
      });
      successNotificationHaptic();
    } catch (error) {
      notify(
        "Could not save career & location",
        error instanceof Error ? error.message : "Please try again.",
      );
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/profile");
  };

  return (
    <UpdateProfileShell
      title="Education & career"
      nextLoading={updateProfile.isPending}
      onCancel={() => router.back()}
      onSubmit={() => void handleSave()}
    >
      <View style={{ gap: spacing.lg }}>
        <SelectField
          label="Highest education"
          value={highestEducation}
          options={dropdowns.highest_education ?? []}
          onChange={(v) => setHighestEducation(v as string)}
          placeholder="Select education"
          icon="school-outline"
        />

        <CustomInput
          label="College / University"
          value={college}
          onChangeText={setCollege}
          placeholder="e.g. IIT Bombay"
          icon="library-outline"
        />

        <SelectField
          label="Employed in"
          value={employedIn}
          options={dropdowns.employed_in ?? []}
          onChange={(v) => setEmployedIn(v as string)}
          placeholder="Select employment type"
          icon="business-outline"
        />

        <SelectField
          label="Occupation"
          value={occupation}
          options={dropdowns.occupation ?? []}
          onChange={(v) => setOccupation(v as string)}
          placeholder="Select occupation"
          icon="briefcase-outline"
        />

        <CustomInput
          label="Organization"
          value={organization}
          onChangeText={setOrganization}
          placeholder="e.g. Infosys, TCS"
          icon="business-outline"
        />

        <SelectField
          label="Annual income"
          value={annualIncome}
          options={dropdowns.annual_income ?? []}
          onChange={(v) => setAnnualIncome(v as string)}
          placeholder="Select income range"
          icon="cash-outline"
        />

        <SelectField
          label="Country"
          value={country}
          options={dropdowns.country ?? []}
          onChange={(v) => setCountry(v as string)}
          placeholder="Select country"
          icon="globe-outline"
        />

        <SelectField
          label="State"
          value={state}
          options={dropdowns.state ?? []}
          onChange={(v) => {
            setState(v as string);
            setCity("");
          }}
          placeholder="Select state"
          icon="map-outline"
        />

        <SelectField
          label="City"
          value={city}
          options={cityOptions}
          onChange={(v) => setCity(v as string)}
          placeholder={state ? `Select city in ${state}` : "Select a state first"}
          icon="location-outline"
          disabled={!state || cityOptions.length === 0}
        />

        <CustomInput
          label="Native place"
          value={nativePlace}
          onChangeText={setNativePlace}
          placeholder="e.g. Jaipur, Rajasthan"
          icon="home-outline"
        />
      </View>
    </UpdateProfileShell>
  );
}
