import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { useDropdownGroup, useDropdownOptions } from '@/api/dropdown/useDropdown';
import { useMyProfile, useUpdateProfile } from '@/api/profile/hooks/useProfile';
import { EditProfileShell } from '@/components/editProfile';
import { CustomInput } from '@/components/ui/CustomInput';
import { SelectField } from '@/components/ui/SelectField';
import { useAppTheme } from '@/theme/useAppTheme';
import { successNotificationHaptic } from '@/utils/haptic';
import { notify } from '@/utils/notify';

const NEXT_ROUTE = '/edit-profile/lifestyle' as const;

/** annual_income dropdown: numeric range-minimum strings, plus a label for "Prefer not to say". */
const INCOME_NOT_DISCLOSED = 'Prefer not to say';

export default function CareerLocationStep() {
  const { spacing } = useAppTheme();
  const params = useLocalSearchParams<{ source?: string }>();
  const { data: profile } = useMyProfile();
  const updateProfile = useUpdateProfile();

  const dropdowns = useDropdownOptions([
    'highest_education',
    'employed_in',
    'occupation',
    'annual_income',
    'country',
    'state',
  ]);
  // City options are grouped by state in the dropdown API response.
  const cityGroups = useDropdownGroup('city');

  // Every field of this step, declared explicitly on this page.
  const [highestEducation, setHighestEducation] = useState('');
  const [college, setCollege] = useState('');
  const [employedIn, setEmployedIn] = useState('');
  const [occupation, setOccupation] = useState('');
  const [organization, setOrganization] = useState('');
  const [annualIncome, setAnnualIncome] = useState('');
  const [country, setCountry] = useState('');
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [nativePlace, setNativePlace] = useState('');

  // Prefill every field from the profile API as soon as it loads.
  const hydratedRef = useRef(false);
  useEffect(() => {
    if (!profile || hydratedRef.current) return;
    hydratedRef.current = true;
    setHighestEducation(profile.highestEducation ?? profile.education ?? '');
    setCollege(profile.college ?? '');
    setEmployedIn(profile.employedIn ?? '');
    setOccupation(profile.occupation ?? '');
    setOrganization(profile.organization ?? '');
    setAnnualIncome(
      profile.annualIncomeAmount !== undefined && profile.annualIncomeAmount !== null
        ? String(profile.annualIncomeAmount)
        : '',
    );
    setCountry(profile.country ?? '');
    setState(profile.state ?? '');
    setCity(profile.city ?? '');
    setNativePlace(profile.nativePlace ?? '');
  }, [profile]);

  const cityOptions = useMemo(() => (state ? (cityGroups[state] ?? []) : []), [cityGroups, state]);

  const handleStateChange = (value: string | string[]) => {
    const next = value as string;
    setState(next);
    const group = cityGroups[next] ?? [];
    if (city && !group.some((option) => option.value === city)) setCity('');
  };

  const handleSave = async () => {
    const optional = (value: string) => (value.trim() ? value.trim() : undefined);

    try {
      await updateProfile.mutateAsync({
        highestEducation: optional(highestEducation),
        education: optional(highestEducation),
        college: optional(college),
        employedIn: optional(employedIn),
        occupation: optional(occupation),
        organization: optional(organization),
        annualIncome: !annualIncome
          ? undefined
          : annualIncome === INCOME_NOT_DISCLOSED
            ? null
            : Number(annualIncome),
        country: optional(country),
        state: optional(state),
        city: optional(city),
        nativePlace: optional(nativePlace),
      });
      successNotificationHaptic();
    } catch (error) {
      notify('Could not save profile', error instanceof Error ? error.message : 'Please try again.');
      return;
    }

    if (params.source === 'profile') router.replace('/(tabs)/profile');
    else router.push(NEXT_ROUTE);
  };

  return (
    <EditProfileShell
      stepIndex={2}
      totalSteps={5}
      icon="briefcase-outline"
      title="Career & Location"
      subtitle="Your education, work and where you live."
      nextLabel="Save & Continue"
      nextLoading={updateProfile.isPending}
      onBack={() => router.back()}
      onCancel={() => router.back()}
      onSkip={() => router.push(NEXT_ROUTE)}
      onNext={() => void handleSave()}
    >
      <View style={{ gap: spacing.lg }}>
        <SelectField
          label="Highest education"
          value={highestEducation}
          options={dropdowns.highest_education ?? []}
          onChange={(value) => setHighestEducation(value as string)}
          placeholder="Select highest education"
          icon="school-outline"
          searchable
        />

        <CustomInput
          label="College / University"
          value={college}
          onChangeText={setCollege}
          placeholder="College or university name"
          icon="school-outline"
        />

        <SelectField
          label="Employed in"
          value={employedIn}
          options={dropdowns.employed_in ?? []}
          onChange={(value) => setEmployedIn(value as string)}
          placeholder="Select employment type"
          icon="business-outline"
        />

        <SelectField
          label="Occupation"
          value={occupation}
          options={dropdowns.occupation ?? []}
          onChange={(value) => setOccupation(value as string)}
          placeholder="Select occupation"
          icon="briefcase-outline"
          searchable
        />

        <CustomInput
          label="Organization"
          value={organization}
          onChangeText={setOrganization}
          placeholder="Organization name"
          icon="business-outline"
        />

        <SelectField
          label="Annual income"
          value={annualIncome}
          options={dropdowns.annual_income ?? []}
          onChange={(value) => setAnnualIncome(value as string)}
          placeholder="Select annual income"
          icon="cash-outline"
          searchable
        />

        <SelectField
          label="Country"
          value={country}
          options={dropdowns.country ?? []}
          onChange={(value) => setCountry(value as string)}
          placeholder="Select country"
          icon="globe-outline"
          searchable
        />

        <SelectField
          label="State"
          value={state}
          options={dropdowns.state ?? []}
          onChange={handleStateChange}
          placeholder="Select state"
          icon="map-outline"
          searchable
        />

        <SelectField
          label="City"
          value={city}
          options={cityOptions}
          onChange={(value) => setCity(value as string)}
          placeholder={state ? `Select city in ${state}` : 'Select a state first'}
          icon="location-outline"
          disabled={!state || cityOptions.length === 0}
          searchable
        />

        <CustomInput
          label="Native place"
          value={nativePlace}
          onChangeText={setNativePlace}
          placeholder="Your native place"
          icon="home-outline"
        />
      </View>
    </EditProfileShell>
  );
}
