import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";

import {
  useDropdownGroup,
  useDropdownOptions,
} from "@/api/dropdown/useDropdown";
import { useMyProfile, useUpdateProfile } from "@/api/profile/hooks/useProfile";

import { CustomInput } from "@/components/ui/CustomInput";
import { SelectField } from "@/components/ui/SelectField";
import { TextArea } from "@/components/ui/TextArea";

import { useAppTheme } from "@/theme/useAppTheme";
import { successNotificationHaptic } from "@/utils/haptic";
import { notify } from "@/utils/notify";

import { UpdateProfileShell } from "./updateProfileShell";

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

type ProfileDetailsForm = {
  maritalStatus: string;
  height: string;
  weight: string;
  bloodGroup: string;

  highestEducation: string;
  college: string;
  employedIn: string;
  occupation: string;
  organization: string;
  annualIncome: string;

  religion: string;
  caste: string;
  subCaste: string;
  gothra: string;
  zodiac: string;

  familyType: string;
  familyStatus: string;
  fatherName: string;
  motherOccupation: string;
  numberOfSiblings: string;
  aboutFamily: string;
};

const INITIAL_FORM: ProfileDetailsForm = {
  maritalStatus: "",
  height: "",
  weight: "",
  bloodGroup: "",

  highestEducation: "",
  college: "",
  employedIn: "",
  occupation: "",
  organization: "",
  annualIncome: "",

  religion: "",
  caste: "",
  subCaste: "",
  gothra: "",
  zodiac: "",

  familyType: "",
  familyStatus: "",
  fatherName: "",
  motherOccupation: "",
  numberOfSiblings: "",
  aboutFamily: "",
};

const DROPDOWN_KEYS = [
  "marital_status",
  "height",
  "blood_group",
  "highest_education",
  "employed_in",
  "occupation",
  "annual_income",
  "religion",
  "gothra",
  "zodiac",
  "family_type",
  "family_status",
] as const;

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

const optionalString = (value: string) =>
  value.trim() ? value.trim() : undefined;

const optionalNumber = (value: string) => {
  if (!value.trim()) return undefined;

  const number = Number(value);

  return Number.isFinite(number) ? number : undefined;
};

const sanitizeDecimal = (value: string) =>
  value.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1");

const hydrateForm = (
  profile: NonNullable<ReturnType<typeof useMyProfile>["data"]>,
): ProfileDetailsForm => ({
  maritalStatus: profile.maritalStatus ?? "",
  height: profile.heightCm != null ? String(profile.heightCm) : "",
  weight: profile.weight != null ? String(profile.weight) : "",
  bloodGroup: profile.bloodGroup ?? "",

  highestEducation: profile.highestEducation ?? profile.education ?? "",
  college: profile.college ?? "",
  employedIn: profile.employedIn ?? "",
  occupation: profile.occupation ?? "",
  organization: profile.organization ?? "",
  annualIncome:
    profile.annualIncomeAmount != null
      ? String(profile.annualIncomeAmount)
      : "",

  religion: profile.religion ?? "",
  caste: profile.caste ?? "",
  subCaste: profile.subCaste ?? "",
  gothra: profile.gothra ?? "",
  zodiac: profile.zodiac ?? profile.starSign ?? "",

  familyType: profile.familyType ?? "",
  familyStatus: profile.familyStatus ?? "",
  fatherName: profile.fatherName ?? "",
  motherOccupation: profile.motherOccupation ?? "",
  numberOfSiblings:
    profile.numberOfSiblings != null ? String(profile.numberOfSiblings) : "",
  aboutFamily: profile.aboutFamily ?? "",
});

// -----------------------------------------------------------------------------
// Validation
// -----------------------------------------------------------------------------

const validateForm = (form: ProfileDetailsForm): string | null => {
  if (form.weight.trim()) {
    const weight = Number(form.weight);

    if (!Number.isFinite(weight) || weight <= 0 || weight > 500) {
      return "Please enter a valid weight between 1 and 500 kg.";
    }
  }

  if (form.height.trim()) {
    const height = Number(form.height);

    if (!Number.isFinite(height) || height <= 0 || height > 300) {
      return "Please select a valid height.";
    }
  }

  if (form.annualIncome.trim()) {
    const income = Number(form.annualIncome);

    if (!Number.isFinite(income) || income < 0) {
      return "Please select a valid annual income.";
    }
  }

  if (form.numberOfSiblings.trim()) {
    const siblings = Number(form.numberOfSiblings);

    if (!Number.isInteger(siblings) || siblings < 0 || siblings > 30) {
      return "Please enter a valid number of siblings.";
    }
  }

  if (form.aboutFamily.length > 600) {
    return "Family description cannot exceed 600 characters.";
  }

  return null;
};

// -----------------------------------------------------------------------------
// Screen
// -----------------------------------------------------------------------------

export default function ProfileDetailsInfo() {
  const { spacing } = useAppTheme();

  const { data: profile } = useMyProfile();
  const updateProfile = useUpdateProfile();

  const dropdowns = useDropdownOptions(DROPDOWN_KEYS);
  const casteGroups = useDropdownGroup("caste");

  const [form, setForm] = useState<ProfileDetailsForm>(INITIAL_FORM);

  // Prevent background profile refetches from overwriting user edits.
  const hydratedRef = useRef(false);

  useEffect(() => {
    if (!profile || hydratedRef.current) return;

    setForm(hydrateForm(profile));
    hydratedRef.current = true;
  }, [profile]);

  // ---------------------------------------------------------------------------
  // Form handlers
  // ---------------------------------------------------------------------------

  const updateField = useCallback(
    <K extends keyof ProfileDetailsForm>(
      field: K,
      value: ProfileDetailsForm[K],
    ) => {
      setForm((previous) => ({
        ...previous,
        [field]: value,
      }));
    },
    [],
  );

  const casteOptions = useMemo(
    () => (form.religion ? (casteGroups[form.religion] ?? []) : []),
    [casteGroups, form.religion],
  );

  const handleReligionChange = useCallback(
    (value: string | string[]) => {
      const religion = Array.isArray(value) ? (value[0] ?? "") : value;

      const availableCastes = casteGroups[religion] ?? [];

      setForm((previous) => ({
        ...previous,
        religion,
        caste: availableCastes.some((option) => option.value === previous.caste)
          ? previous.caste
          : "",
      }));
    },
    [casteGroups],
  );

  // ---------------------------------------------------------------------------
  // Save
  // ---------------------------------------------------------------------------

  const handleSave = useCallback(async () => {
    if (updateProfile.isPending) return;

    const validationError = validateForm(form);

    if (validationError) {
      notify("Invalid profile details", validationError);
      return;
    }

    try {
      await updateProfile.mutateAsync({
        maritalStatus: optionalString(form.maritalStatus),

        height: optionalNumber(form.height),
        weight: optionalNumber(form.weight),
        bloodGroup: optionalString(form.bloodGroup),

        highestEducation: optionalString(form.highestEducation),
        education: optionalString(form.highestEducation),
        college: optionalString(form.college),

        employedIn: optionalString(form.employedIn),
        occupation: optionalString(form.occupation),
        organization: optionalString(form.organization),

        annualIncome: optionalNumber(form.annualIncome),

        religion: optionalString(form.religion),
        caste: optionalString(form.caste),
        subCaste: optionalString(form.subCaste),
        gothra: optionalString(form.gothra),

        zodiac: optionalString(form.zodiac),
        starSign: optionalString(form.zodiac),

        familyType: optionalString(form.familyType),
        familyStatus: optionalString(form.familyStatus),

        fatherName: optionalString(form.fatherName),
        motherOccupation: optionalString(form.motherOccupation),

        numberOfSiblings: optionalNumber(form.numberOfSiblings),
        aboutFamily: optionalString(form.aboutFamily),
      });

      successNotificationHaptic();
      notify("Saved", "Your profile details have been updated.");

      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace("/(tabs)/profile");
      }
    } catch (error) {
      notify(
        "Could not save profile details",
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
    }
  }, [form, updateProfile]);

  // ---------------------------------------------------------------------------
  // UI
  // ---------------------------------------------------------------------------

  return (
    <UpdateProfileShell
      title="Profile Details"
      nextLoading={updateProfile.isPending}
      onCancel={() => router.back()}
      onSubmit={() => void handleSave()}
    >
      <View style={{ gap: spacing.lg }}>
        {/* Physical Details */}

        <SelectField
          label="Marital status"
          value={form.maritalStatus}
          options={dropdowns.marital_status ?? []}
          onChange={(value) => updateField("maritalStatus", value as string)}
          placeholder="Select marital status"
          icon="heart-outline"
        />

        <SelectField
          label="Height"
          value={form.height}
          options={dropdowns.height ?? []}
          onChange={(value) => updateField("height", value as string)}
          placeholder="Select height"
          icon="trending-up-outline"
          searchable
        />

        <CustomInput
          label="Weight (kg)"
          value={form.weight}
          onChangeText={(value) =>
            updateField("weight", sanitizeDecimal(value))
          }
          placeholder="e.g. 65"
          icon="barbell-outline"
          keyboardType="decimal-pad"
        />

        <SelectField
          label="Blood group"
          value={form.bloodGroup}
          options={dropdowns.blood_group ?? []}
          onChange={(value) => updateField("bloodGroup", value as string)}
          placeholder="Select blood group"
          icon="water-outline"
        />

        {/* Education & Career */}

        <SelectField
          label="Highest education"
          value={form.highestEducation}
          options={dropdowns.highest_education ?? []}
          onChange={(value) => updateField("highestEducation", value as string)}
          placeholder="Select highest education"
          icon="school-outline"
          searchable
        />

        <CustomInput
          label="College / University"
          value={form.college}
          onChangeText={(value) => updateField("college", value)}
          placeholder="College or university name"
          icon="school-outline"
        />

        <SelectField
          label="Employed in"
          value={form.employedIn}
          options={dropdowns.employed_in ?? []}
          onChange={(value) => updateField("employedIn", value as string)}
          placeholder="Select employment type"
          icon="business-outline"
        />

        <SelectField
          label="Occupation"
          value={form.occupation}
          options={dropdowns.occupation ?? []}
          onChange={(value) => updateField("occupation", value as string)}
          placeholder="Select occupation"
          icon="briefcase-outline"
          searchable
        />

        <CustomInput
          label="Organization"
          value={form.organization}
          onChangeText={(value) => updateField("organization", value)}
          placeholder="Organization name"
          icon="business-outline"
        />

        <SelectField
          label="Annual income"
          value={form.annualIncome}
          options={dropdowns.annual_income ?? []}
          onChange={(value) => updateField("annualIncome", value as string)}
          placeholder="Select annual income"
          icon="cash-outline"
          searchable
        />

        {/* Religion & Community */}

        <SelectField
          label="Religion"
          value={form.religion}
          options={dropdowns.religion ?? []}
          onChange={handleReligionChange}
          placeholder="Select religion"
          icon="sunny-outline"
          searchable
        />

        <SelectField
          label="Caste"
          value={form.caste}
          options={casteOptions}
          onChange={(value) => updateField("caste", value as string)}
          placeholder={
            form.religion
              ? `Select caste (${form.religion})`
              : "Select a religion first"
          }
          icon="people-outline"
          disabled={!form.religion || casteOptions.length === 0}
          searchable
        />

        <CustomInput
          label="Sub-caste"
          value={form.subCaste}
          onChangeText={(value) => updateField("subCaste", value)}
          placeholder="Your sub-caste (optional)"
          icon="people-outline"
        />

        <SelectField
          label="Gothra"
          value={form.gothra}
          options={dropdowns.gothra ?? []}
          onChange={(value) => updateField("gothra", value as string)}
          placeholder="Select gothra"
          icon="book-outline"
          searchable
        />

        <SelectField
          label="Zodiac / Star sign"
          value={form.zodiac}
          options={dropdowns.zodiac ?? []}
          onChange={(value) => updateField("zodiac", value as string)}
          placeholder="Select zodiac"
          icon="star-outline"
        />

        {/* Family Details */}

        <SelectField
          label="Family type"
          value={form.familyType}
          options={dropdowns.family_type ?? []}
          onChange={(value) => updateField("familyType", value as string)}
          placeholder="Select family type"
          icon="home-outline"
        />

        <SelectField
          label="Family status"
          value={form.familyStatus}
          options={dropdowns.family_status ?? []}
          onChange={(value) => updateField("familyStatus", value as string)}
          placeholder="Select family status"
          icon="business-outline"
        />

        <CustomInput
          label="Father's name"
          value={form.fatherName}
          onChangeText={(value) => updateField("fatherName", value)}
          placeholder="Father's name"
          icon="person-outline"
          autoCapitalize="words"
        />

        <CustomInput
          label="Father's occupation"
          value={form.motherOccupation}
          onChangeText={(value) => updateField("motherOccupation", value)}
          placeholder="Father's occupation"
          icon="briefcase-outline"
        />

        <CustomInput
          label="Number of siblings"
          value={form.numberOfSiblings}
          onChangeText={(value) =>
            updateField(
              "numberOfSiblings",
              value.replace(/\D/g, "").slice(0, 2),
            )
          }
          placeholder="e.g. 2"
          icon="people-outline"
          keyboardType="number-pad"
          maxLength={2}
        />

        <TextArea
          label="About family"
          value={form.aboutFamily}
          onChangeText={(value) =>
            updateField("aboutFamily", value.slice(0, 600))
          }
          placeholder="Tell us about your family, values, traditions and lifestyle..."
          maxLength={600}
          minRows={5}
          maxRows={10}
        />
      </View>
    </UpdateProfileShell>
  );
}
