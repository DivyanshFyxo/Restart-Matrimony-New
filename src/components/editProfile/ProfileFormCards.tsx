import type { ReactNode } from "react";
import { ActivityIndicator, View } from "react-native";

import {
  useDropdownGroup,
  useDropdownOptions,
  useLocationOptions,
} from "@/api/dropdown/useDropdown";
import { DateField } from "@/components/auth/DateField";
import { CustomInput } from "@/components/ui/CustomInput";
import { FieldLabel } from "@/components/ui/FieldMessage";
import { SelectField } from "@/components/ui/SelectField";
import { TextArea } from "@/components/ui/TextArea";
import { PINCODE_LENGTH, usePincodeField } from "@/hooks/usePincodeField";
import type { ProfileFormState } from "@/hooks/useProfileForm";
import { useAppTheme } from "@/theme/useAppTheme";
import {
  ABOUT_MAX_LENGTH,
  splitList,
  type FormGroupId,
  type ProfileField,
} from "@/utils/profileForm";

import { AvatarPicker } from "./AvatarPicker";
import { ChipSelect } from "./ChipSelect";
import { FormCard } from "./FormCard";
import { InterestsInput } from "./InterestsInput";

type FieldsProps = { state: ProfileFormState };

const MAX_INTERESTS = 15;

/** Props every single-choice field shares. */
const bind = (state: ProfileFormState, field: ProfileField) => ({
  value: state.form[field],
  error: state.errors[field],
  onChange: (value: string | string[]) =>
    state.change({ [field]: String(value) }),
});

/** Props every text field shares. */
const bindText = (state: ProfileFormState, field: ProfileField) => ({
  value: state.form[field],
  error: state.errors[field],
  onChangeText: (value: string) => state.change({ [field]: value }),
});

function AboutCard({ state }: FieldsProps) {
  const { form, errors, change, profile } = state;
  const dropdowns = useDropdownOptions(["gender", "marital_status"]);

  return (
    <FormCard title="About you" icon="person-outline">
      <AvatarPicker uri={profile?.profilePhoto} />
      <CustomInput
        label="Full name"
        required
        {...bindText(state, "fullName")}
        placeholder="Your full name"
        icon="person-outline"
        autoCapitalize="words"
      />
      <View>
        <FieldLabel label="Date of birth" required />
        <DateField
          value={form.dateOfBirth}
          onChange={(dateOfBirth) => change({ dateOfBirth })}
          error={errors.dateOfBirth}
        />
      </View>
      <ChipSelect
        label="Gender"
        required
        options={dropdowns.gender}
        {...bind(state, "gender")}
      />
      <ChipSelect
        label="Marital status"
        required
        options={dropdowns.marital_status}
        {...bind(state, "maritalStatus")}
      />
    </FormCard>
  );
}

function ContactCard({ state }: FieldsProps) {
  const { profile } = state;

  return (
    <FormCard title="Contact" icon="call-outline">
      <CustomInput
        label="Mobile number"
        value={profile?.phoneNumber ?? ""}
        placeholder="Your mobile number"
        icon="call-outline"
        disabled
        helperText="Your mobile number cannot be changed."
      />
      <CustomInput
        label="Email"
        {...bindText(state, "email")}
        placeholder="you@example.com"
        icon="mail-outline"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
      />
    </FormCard>
  );
}

function LocationCard({ state }: FieldsProps) {
  const { colors } = useAppTheme();
  const { form, errors, change, profile } = state;
  const dropdowns = useDropdownOptions(["country"]);
  const places = useLocationOptions(form.stateId);

  // The app only covers India, so the country is filled in, never asked.
  const country = form.country || (dropdowns.country[0]?.value ?? "");

  const pincode = usePincodeField({
    pincode: form.pincode,
    cityId: form.cityId,
    onType: (text) => change({ pincode: text, pincodeId: "" }),
    onPlace: ({ pincodeId, cityId, stateId }) =>
      change({ pincodeId, cityId, stateId, country }),
  });

  // A pincode belongs to one city, so picking another place clears it.
  const changeState = (stateId: string) => {
    if (stateId === form.stateId) return;
    pincode.cancel();
    change({ stateId, cityId: "", pincode: "", pincodeId: "", country });
  };

  const changeCity = (cityId: string) => {
    if (cityId === form.cityId) return;
    pincode.cancel();
    change({ cityId, pincode: "", pincodeId: "", country });
  };

  return (
    <FormCard title="Location" icon="location-outline">
      <CustomInput
        label="Pincode"
        value={form.pincode}
        onChangeText={pincode.type}
        onFocus={pincode.preload}
        error={errors.pincode ?? pincode.message}
        helperText={
          pincode.loading
            ? "Finding your state and city…"
            : "Enter your pincode and we'll fill in your state and city."
        }
        placeholder="6-digit pincode"
        icon="pin-outline"
        keyboardType="number-pad"
        maxLength={PINCODE_LENGTH}
        right={
          pincode.loading ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : undefined
        }
      />
      {pincode.choices.length > 0 ? (
        <ChipSelect
          label="This pincode covers more than one area. Which is yours?"
          value={form.pincodeId}
          options={pincode.choices}
          onChange={pincode.choose}
        />
      ) : null}
      <SelectField
        label="State"
        value={form.stateId}
        options={places.states}
        onChange={(value) => changeState(String(value))}
        fallbackLabel={profile?.state}
        placeholder="Select state"
        icon="map-outline"
        clearable={false}
      />
      <SelectField
        label="City / District"
        value={form.cityId}
        options={places.cities}
        onChange={(value) => changeCity(String(value))}
        fallbackLabel={profile?.city}
        placeholder={form.stateId ? "Select city" : "Select a state first"}
        icon="business-outline"
        disabled={!form.stateId}
        clearable={false}
      />
      <CustomInput
        label="Native place"
        {...bindText(state, "nativePlace")}
        placeholder="Where your family is from"
        icon="home-outline"
        autoCapitalize="words"
      />
    </FormCard>
  );
}

function SettingsCard({ state }: FieldsProps) {
  const dropdowns = useDropdownOptions(["profile_created_by", "privacy"]);

  return (
    <FormCard title="Profile settings" icon="settings-outline">
      <SelectField
        label="Profile created by"
        options={dropdowns.profile_created_by}
        {...bind(state, "profileCreatedBy")}
        placeholder="Who created this profile?"
        icon="person-add-outline"
        clearable={false}
      />
      <SelectField
        label="Who can see your profile"
        options={dropdowns.privacy}
        {...bind(state, "privacy")}
        placeholder="Select privacy"
        icon="lock-closed-outline"
        clearable={false}
      />
    </FormCard>
  );
}

function PhysicalCard({ state }: FieldsProps) {
  const { change } = state;
  const dropdowns = useDropdownOptions(["height", "blood_group"]);

  return (
    <FormCard title="Physical details" icon="body-outline">
      <SelectField
        label="Height"
        options={dropdowns.height}
        {...bind(state, "height")}
        placeholder="Select height"
        icon="resize-outline"
        clearable={false}
      />
      <CustomInput
        label="Weight (kg)"
        {...bindText(state, "weight")}
        onChangeText={(value) =>
          change({ weight: value.replace(/[^\d.]/g, "") })
        }
        placeholder="e.g. 65"
        icon="barbell-outline"
        keyboardType="decimal-pad"
        maxLength={5}
      />
      <SelectField
        label="Blood group"
        options={dropdowns.blood_group}
        {...bind(state, "bloodGroup")}
        placeholder="Select blood group"
        icon="water-outline"
        clearable={false}
      />
      <CustomInput
        label="Health information"
        {...bindText(state, "healthInfo")}
        placeholder="Anything a partner should know"
        icon="medkit-outline"
      />
    </FormCard>
  );
}

function FaithCard({ state }: FieldsProps) {
  const { form, change } = state;
  const dropdowns = useDropdownOptions(["religion", "gothra", "zodiac"]);
  const castes = useDropdownGroup("caste");
  const casteOptions = castes[form.religion] ?? [];

  const changeReligion = (religion: string) => {
    // Keep the caste only if it also belongs to the new religion.
    const keepsCaste = castes[religion]?.some(
      (option) => option.value === form.caste,
    );
    change({ religion, ...(keepsCaste ? {} : { caste: "" }) });
  };

  return (
    <FormCard title="Religion & community" icon="sparkles-outline">
      <SelectField
        label="Religion"
        value={form.religion}
        options={dropdowns.religion}
        onChange={(value) => changeReligion(String(value))}
        placeholder="Select religion"
        icon="sunny-outline"
        clearable={false}
      />
      <SelectField
        label="Caste"
        options={casteOptions}
        {...bind(state, "caste")}
        placeholder={form.religion ? "Select caste" : "Select a religion first"}
        icon="people-outline"
        disabled={casteOptions.length === 0}
        clearable={false}
      />
      <CustomInput
        label="Sub-caste"
        {...bindText(state, "subCaste")}
        placeholder="Your sub-caste"
        icon="people-circle-outline"
        autoCapitalize="words"
      />
      <SelectField
        label="Gothra"
        options={dropdowns.gothra}
        {...bind(state, "gothra")}
        placeholder="Select gothra"
        icon="flower-outline"
        clearable={false}
      />
      <SelectField
        label="Zodiac sign"
        options={dropdowns.zodiac}
        {...bind(state, "zodiac")}
        placeholder="Select zodiac sign"
        icon="star-outline"
        clearable={false}
      />
    </FormCard>
  );
}

function EducationCard({ state }: FieldsProps) {
  const dropdowns = useDropdownOptions(["highest_education"]);

  return (
    <FormCard title="Education" icon="school-outline">
      <SelectField
        label="Highest education"
        options={dropdowns.highest_education}
        {...bind(state, "highestEducation")}
        placeholder="Select education"
        icon="school-outline"
        clearable={false}
      />
      <CustomInput
        label="College / University"
        {...bindText(state, "college")}
        placeholder="Where you studied"
        icon="library-outline"
        autoCapitalize="words"
      />
    </FormCard>
  );
}

function WorkCard({ state }: FieldsProps) {
  const dropdowns = useDropdownOptions(["employed_in", "occupation", "annual_income"]);

  return (
    <FormCard title="Work" icon="briefcase-outline">
      <SelectField
        label="Employed in"
        options={dropdowns.employed_in}
        {...bind(state, "employedIn")}
        placeholder="Select employment type"
        icon="business-outline"
        clearable={false}
      />
      <SelectField
        label="Occupation"
        options={dropdowns.occupation}
        {...bind(state, "occupation")}
        placeholder="Select occupation"
        icon="briefcase-outline"
        clearable={false}
      />
      <CustomInput
        label="Organization"
        {...bindText(state, "organization")}
        placeholder="Where you work"
        icon="business-outline"
        autoCapitalize="words"
      />
      <SelectField
        label="Annual income"
        options={dropdowns.annual_income}
        {...bind(state, "annualIncome")}
        placeholder="Select annual income"
        icon="cash-outline"
        clearable={false}
      />
    </FormCard>
  );
}

function FamilyBackgroundCard({ state }: FieldsProps) {
  const dropdowns = useDropdownOptions(["family_type", "family_status"]);

  return (
    <FormCard title="Family background" icon="home-outline">
      <ChipSelect
        label="Family type"
        options={dropdowns.family_type}
        {...bind(state, "familyType")}
      />
      <SelectField
        label="Family status"
        options={dropdowns.family_status}
        {...bind(state, "familyStatus")}
        placeholder="Select family status"
        icon="ribbon-outline"
        clearable={false}
      />
    </FormCard>
  );
}

function FamilyMembersCard({ state }: FieldsProps) {
  const { form, change } = state;

  return (
    <FormCard title="Family members" icon="people-outline">
      <CustomInput
        label="Father's name"
        {...bindText(state, "fatherName")}
        placeholder="Father's name"
        icon="person-outline"
        autoCapitalize="words"
      />
      <CustomInput
        label="Mother's occupation"
        {...bindText(state, "motherOccupation")}
        placeholder="e.g. Homemaker, Teacher"
        icon="briefcase-outline"
        autoCapitalize="words"
      />
      <CustomInput
        label="Number of siblings"
        {...bindText(state, "numberOfSiblings")}
        onChangeText={(value) =>
          change({ numberOfSiblings: value.replace(/\D/g, "") })
        }
        placeholder="e.g. 2"
        icon="people-outline"
        keyboardType="number-pad"
        maxLength={2}
      />
      <TextArea
        label="About your family"
        value={form.aboutFamily}
        onChangeText={(aboutFamily) => change({ aboutFamily })}
        placeholder="Values, traditions and what makes your family special"
        maxLength={ABOUT_MAX_LENGTH}
        minRows={4}
        maxRows={10}
      />
    </FormCard>
  );
}

function StoryCard({ state }: FieldsProps) {
  const { form, change } = state;

  return (
    <FormCard title="Your story" icon="chatbubble-ellipses-outline">
      <TextArea
        label="About me"
        value={form.aboutMe}
        onChangeText={(aboutMe) => change({ aboutMe })}
        placeholder="What makes you happy, and who are you hoping to meet?"
        maxLength={ABOUT_MAX_LENGTH}
        minRows={5}
        maxRows={10}
      />
    </FormCard>
  );
}

function HabitsCard({ state }: FieldsProps) {
  // `habit` drives both smoking and drinking.
  const dropdowns = useDropdownOptions(["diet", "habit"]);

  return (
    <FormCard title="Habits" icon="leaf-outline">
      <ChipSelect
        label="Diet"
        options={dropdowns.diet}
        {...bind(state, "diet")}
      />
      <ChipSelect
        label="Smoking"
        options={dropdowns.habit}
        {...bind(state, "smoke")}
      />
      <ChipSelect
        label="Drinking"
        options={dropdowns.habit}
        {...bind(state, "drink")}
      />
    </FormCard>
  );
}

function InterestsCard({ state }: FieldsProps) {
  const { form, change } = state;

  return (
    <FormCard title="Interests" icon="heart-outline">
      <InterestsInput
        value={splitList(form.interests)}
        onChange={(interests) => change({ interests: interests.join(", ") })}
        placeholder="e.g. Travelling"
        helperText="Type an interest and tap + to add it."
        maxCount={MAX_INTERESTS}
      />
    </FormCard>
  );
}

const CARDS: Record<FormGroupId, (props: FieldsProps) => ReactNode> = {
  about: AboutCard,
  contact: ContactCard,
  location: LocationCard,
  settings: SettingsCard,
  physical: PhysicalCard,
  faith: FaithCard,
  education: EducationCard,
  work: WorkCard,
  familyBackground: FamilyBackgroundCard,
  familyMembers: FamilyMembersCard,
  story: StoryCard,
  habits: HabitsCard,
  interests: InterestsCard,
};

/** The given form cards, in order. */
export function ProfileFormCards({
  groups,
  state,
}: FieldsProps & { groups: readonly FormGroupId[] }) {
  return groups.map((group) => {
    const Card = CARDS[group];
    return <Card key={group} state={state} />;
  });
}
