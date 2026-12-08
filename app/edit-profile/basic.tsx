import { useEffect, useMemo, useRef } from "react";
import Animated, { FadeIn } from "react-native-reanimated";
import { View } from "react-native";

import { useDropdownGroup, useDropdownOptions } from "@/api/dropdown/useDropdown";
import { DateField } from "@/components/auth/DateField";
import { EditProfileShell } from "@/components/editProfile";
import { CustomInput } from "@/components/ui/CustomInput";
import { SelectField } from "@/components/ui/SelectField";
import { AppText } from "@/components/ui/AppText";
import { useStepSave } from "@/hooks/useStepSave";
import { PROFILE_STEPS } from "@/schemas/editProfile";
import { useAppTheme } from "@/theme/useAppTheme";

const STEP_INDEX = PROFILE_STEPS.findIndex((s) => s.id === "basic");
const TOTAL = PROFILE_STEPS.length;

export default function BasicStep() {
  const { spacing } = useAppTheme();
  const cityGroups = useDropdownGroup("city");
  const stateOptions = useDropdownOptions("state");
  const stateWasChangedByUser = useRef(false);

  const {
    draft,
    errors,
    saving,
    setField,
    handleBack,
    handleCancel,
    handleSkip,
    handleSave,
  } = useStepSave("basic", (d) => {
    const name = ((d.fullName as string | undefined) ?? "").trim();
    const spaceIdx = name.indexOf(" ");
    const firstName = spaceIdx > 0 ? name.slice(0, spaceIdx) : name;
    const lastName = spaceIdx > 0 ? name.slice(spaceIdx + 1) : "";

    return {
      firstName,
      ...(lastName ? { lastName } : {}),
      dateOfBirth: (d.dob as string | undefined) ?? undefined,
      state: (d.state as string | undefined) ?? undefined,
      city: (d.city as string | undefined) ?? undefined,
    };
  });

  const selectedState = (draft.state as string) ?? "";
  const selectedCity = (draft.city as string) ?? "";

  // If profile has city but no state, infer state from grouped data.
  useEffect(() => {
    if (!selectedCity || Object.keys(cityGroups).length === 0) return;
    const normalizedCity = selectedCity.trim().toLocaleLowerCase();
    const matchedState = Object.entries(cityGroups).find(([, cities]) =>
      cities.some((city) => city.value.trim().toLocaleLowerCase() === normalizedCity),
    )?.[0];

    if (!selectedState && matchedState) {
      setField("state", matchedState);
    } else if (selectedState && matchedState && matchedState !== selectedState) {
      if (stateWasChangedByUser.current) setField("city", "");
      else setField("state", matchedState);
    } else if (selectedState && cityGroups[selectedState] && !matchedState) {
      setField("city", "");
    }
  }, [cityGroups, selectedCity, selectedState, setField]);

  const cityOptions = useMemo(() => {
    return selectedState ? cityGroups[selectedState] ?? [] : [];
  }, [cityGroups, selectedState]);
  const selectedCityValue = cityOptions.find((option) =>
    option.value.trim().toLocaleLowerCase() === selectedCity.trim().toLocaleLowerCase(),
  )?.value ?? '';

  return (
    <EditProfileShell
      stepIndex={STEP_INDEX}
      totalSteps={TOTAL}
      icon="id-card-outline"
      title="Basic Details"
      subtitle="The essentials that everyone will see on your profile."
      nextLabel="Save & Continue"
      nextLoading={saving}
      onBack={handleBack}
      onCancel={handleCancel}
      onSkip={handleSkip}
      onNext={() => void handleSave()}
    >
      <Animated.View
        entering={FadeIn.duration(220)}
        style={{ gap: spacing.lg }}
      >
        <CustomInput
          label="Full name"
          required
          value={(draft.fullName as string) ?? ""}
          onChangeText={(text) => setField("fullName", text)}
          error={errors.fullName}
          placeholder="Your full name"
          icon="person-outline"
          autoCapitalize="words"
        />

        <View>
          <View style={{ flexDirection: "row", marginBottom: spacing.sm }}>
            <AppText variant="bodyMedium">Date of birth</AppText>
            <AppText variant="bodyMedium" color="primary">
              {" "}
              *
            </AppText>
          </View>
          <DateField
            value={(draft.dob as string) ?? ""}
            onChange={(date) => setField("dob", date)}
            error={errors.dob}
          />
        </View>

        {stateOptions.length > 0 ? (
          <SelectField
            label="State"
            value={selectedState}
            options={stateOptions}
            onChange={(v) => {
              const nextState = v as string;
              stateWasChangedByUser.current = true;
              setField("state", nextState);
              const cities = cityGroups[nextState];
              if (
                selectedCity &&
                cities &&
                !cities.some((c) => c.value === selectedCity)
              ) {
                setField("city", "");
              }
            }}
            searchable
            icon="map-outline"
            placeholder="Select state"
          />
        ) : null}

        <SelectField
          label="Current city"
          required
          value={selectedCityValue}
          options={cityOptions}
          onChange={(v) => setField("city", v as string)}
          disabled={!selectedState || cityOptions.length === 0}
          searchable
          icon="location-outline"
          error={errors.city}
          placeholder={
            selectedState ? `Select city in ${selectedState}` : "Select a state first"
          }
        />
      </Animated.View>
    </EditProfileShell>
  );
}
