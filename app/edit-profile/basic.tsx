import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";

import { useDropdownOptions } from "@/api/dropdown/useDropdown";
import { useMyProfile, useUpdateProfile } from "@/api/profile/hooks/useProfile";
import { DateField } from "@/components/auth/DateField";
import { EditProfileShell } from "@/components/editProfile";
import { AppText } from "@/components/ui/AppText";
import { CustomInput } from "@/components/ui/CustomInput";
import { SelectField } from "@/components/ui/SelectField";
import { TextArea } from "@/components/ui/TextArea";
import { useAppTheme } from "@/theme/useAppTheme";
import { successNotificationHaptic } from "@/utils/haptic";
import { notify } from "@/utils/notify";

/** ISO/API date -> DD/MM/YYYY for DateField. */
function toDisplayDob(value?: string): string {
  if (!value) return "";
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) return value;
  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return iso ? `${iso[3]}/${iso[2]}/${iso[1]}` : value;
}

const NEXT_ROUTE = "/edit-profile/religion" as const;

export default function BasicDetailsStep() {
  const { spacing } = useAppTheme();
  const params = useLocalSearchParams<{ source?: string }>();
  const { data: profile } = useMyProfile();
  const updateProfile = useUpdateProfile();

  const dropdowns = useDropdownOptions([
    "gender",
    "marital_status",
    "profile_created_by",
    "height",
    "blood_group",
    "privacy",
  ]);

  // Every field of this step, declared explicitly on this page.
  const [fullName, setFullName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState("");
  const [maritalStatus, setMaritalStatus] = useState("");
  const [profileCreatedBy, setProfileCreatedBy] = useState("");
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [healthInfo, setHealthInfo] = useState("");
  const [aboutMe, setAboutMe] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [privacy, setPrivacy] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Prefill every field from the profile API as soon as it loads.
  const hydratedRef = useRef(false);
  useEffect(() => {
    if (!profile || hydratedRef.current) return;
    hydratedRef.current = true;
    setFullName(
      profile.fullName ??
        profile.name ??
        [profile.firstName, profile.lastName].filter(Boolean).join(" "),
    );
    setDateOfBirth(toDisplayDob(profile.dateOfBirth));
    setGender(profile.gender ?? "");
    setMaritalStatus(profile.maritalStatus ?? "");
    setProfileCreatedBy(profile.profileCreatedBy ?? "");
    setHeight(profile.heightCm !== undefined ? String(profile.heightCm) : "");
    setWeight(profile.weight !== undefined ? String(profile.weight) : "");
    setBloodGroup(profile.bloodGroup ?? "");
    setHealthInfo(profile.healthInfo ?? "");
    setAboutMe(profile.aboutMe ?? profile.about ?? profile.bio ?? "");
    setPhone(profile.phoneNumber ?? "");
    setEmail(profile.email ?? "");
    setPrivacy(profile.privacy ?? "");
  }, [profile]);

  const handleSave = async () => {
    const nextErrors: Record<string, string> = {};
    if (!fullName.trim()) nextErrors.fullName = "Full name is required";
    if (!dateOfBirth.trim())
      nextErrors.dateOfBirth = "Date of birth is required";
    if (!gender) nextErrors.gender = "Gender is required";
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = "Enter a valid email address";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      notify("Almost there", "Please complete the highlighted fields.");
      return;
    }

    const name = fullName.trim();
    const spaceIdx = name.indexOf(" ");
    const weightValue = Number(weight);
    const optional = (value: string) =>
      value.trim() ? value.trim() : undefined;

    try {
      await updateProfile.mutateAsync({
        fullName: name,
        firstName: spaceIdx > 0 ? name.slice(0, spaceIdx) : name,
        ...(spaceIdx > 0 ? { lastName: name.slice(spaceIdx + 1) } : {}),
        dateOfBirth,
        gender,
        maritalStatus: optional(maritalStatus),
        profileCreatedBy: optional(profileCreatedBy),
        height: height ? Number(height) : undefined,
        weight:
          weight.trim() && Number.isFinite(weightValue)
            ? weightValue
            : undefined,
        bloodGroup: optional(bloodGroup),
        healthInfo: optional(healthInfo),
        aboutMe: optional(aboutMe),
        about: optional(aboutMe),
        email: optional(email),
        privacy: optional(privacy),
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
      stepIndex={0}
      totalSteps={5}
      icon="id-card-outline"
      title="Basic Details"
      subtitle="The essentials that everyone will see on your profile."
      nextLabel="Save & Continue"
      nextLoading={updateProfile.isPending}
      onBack={() => router.back()}
      onCancel={() => router.back()}
      onSkip={() => router.push(NEXT_ROUTE)}
      onNext={() => void handleSave()}
    >
      <View style={{ gap: spacing.lg }}>
        <CustomInput
          label="Full name"
          required
          value={fullName}
          onChangeText={setFullName}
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
            value={dateOfBirth}
            onChange={setDateOfBirth}
            error={errors.dateOfBirth}
          />
        </View>

        <SelectField
          label="Gender"
          required
          value={gender}
          options={dropdowns.gender ?? []}
          onChange={(value) => setGender(value as string)}
          error={errors.gender}
          placeholder="Select gender"
          icon="person-outline"
        />

        <CustomInput
          label="Phone number"
          value={phone}
          onChangeText={setPhone}
          placeholder="Your phone number"
          icon="call-outline"
          keyboardType="phone-pad"
          disabled
          helperText="Your verified phone number cannot be changed here."
        />

        <CustomInput
          label="Email"
          value={email}
          onChangeText={setEmail}
          error={errors.email}
          placeholder="Your email address"
          icon="mail-outline"
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <SelectField
          label="Marital status"
          value={maritalStatus}
          options={dropdowns.marital_status ?? []}
          onChange={(value) => setMaritalStatus(value as string)}
          placeholder="Select marital status"
          icon="heart-outline"
        />

        <SelectField
          label="Profile created by"
          value={profileCreatedBy}
          options={dropdowns.profile_created_by ?? []}
          onChange={(value) => setProfileCreatedBy(value as string)}
          placeholder="Who created this profile?"
          icon="person-add-outline"
        />

        <SelectField
          label="Height"
          value={height}
          options={dropdowns.height ?? []}
          onChange={(value) => setHeight(value as string)}
          placeholder="Select height"
          icon="trending-up-outline"
          searchable
        />

        <CustomInput
          label="Weight (kg)"
          value={weight}
          onChangeText={(text) => setWeight(text.replace(/[^0-9.]/g, ""))}
          placeholder="e.g. 65"
          icon="barbell-outline"
          keyboardType="numeric"
        />

        <SelectField
          label="Blood group"
          value={bloodGroup}
          options={dropdowns.blood_group ?? []}
          onChange={(value) => setBloodGroup(value as string)}
          placeholder="Select blood group"
          icon="water-outline"
        />

        <CustomInput
          label="Health information"
          value={healthInfo}
          onChangeText={setHealthInfo}
          placeholder="Any health information you'd like to share"
          icon="medkit-outline"
        />

        <TextArea
          label="About me"
          value={aboutMe}
          onChangeText={setAboutMe}
          placeholder="Tell us about yourself, your journey and what you're looking for..."
          maxLength={600}
          minRows={5}
          maxRows={10}
        />

        <SelectField
          label="Profile privacy"
          value={privacy}
          options={dropdowns.privacy ?? []}
          onChange={(value) => setPrivacy(value as string)}
          placeholder="Select privacy"
          icon="lock-closed-outline"
        />
      </View>
    </EditProfileShell>
  );
}
