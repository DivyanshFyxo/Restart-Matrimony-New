import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { useDropdownOptions } from '@/api/dropdown/useDropdown';
import { useMyProfile, useUpdateProfile } from '@/api/profile/hooks/useProfile';
import { EditProfileShell, InterestsInput } from '@/components/editProfile';
import { SelectField } from '@/components/ui/SelectField';
import { useAppTheme } from '@/theme/useAppTheme';
import { successNotificationHaptic } from '@/utils/haptic';
import { notify } from '@/utils/notify';

const NEXT_ROUTE = '/edit-profile/photos' as const;

export default function LifestyleStep() {
  const { spacing } = useAppTheme();
  const params = useLocalSearchParams<{ source?: string }>();
  const { data: profile } = useMyProfile();
  const updateProfile = useUpdateProfile();

  // `habit` options (Never / Occasionally / Regularly) drive both smoke and drink.
  const dropdowns = useDropdownOptions(['diet', 'habit']);

  // Every field of this step, declared explicitly on this page.
  const [diet, setDiet] = useState('');
  const [smoke, setSmoke] = useState('');
  const [drink, setDrink] = useState('');
  const [hobbies, setHobbies] = useState<string[]>([]);

  // Prefill every field from the profile API as soon as it loads.
  const hydratedRef = useRef(false);
  useEffect(() => {
    if (!profile || hydratedRef.current) return;
    hydratedRef.current = true;
    setDiet(profile.diet ?? '');
    setSmoke(profile.smoke ?? '');
    setDrink(profile.drink ?? '');
    setHobbies(
      profile.interests?.length
        ? profile.interests
        : profile.hobbies
          ? profile.hobbies.split(',').map((item) => item.trim()).filter(Boolean)
          : [],
    );
  }, [profile]);

  const handleSave = async () => {
    const optional = (value: string) => (value.trim() ? value.trim() : undefined);

    try {
      await updateProfile.mutateAsync({
        diet: optional(diet),
        smoke: optional(smoke),
        drink: optional(drink),
        hobbies: hobbies.length ? hobbies.join(', ') : undefined,
        interests: hobbies.length ? hobbies : undefined,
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
      stepIndex={3}
      totalSteps={5}
      icon="heart-outline"
      title="Lifestyle"
      subtitle="Your habits and interests."
      nextLabel="Save & Continue"
      nextLoading={updateProfile.isPending}
      onBack={() => router.back()}
      onCancel={() => router.back()}
      onSkip={() => router.push(NEXT_ROUTE)}
      onNext={() => void handleSave()}
    >
      <View style={{ gap: spacing.lg }}>
        <SelectField
          label="Diet"
          value={diet}
          options={dropdowns.diet ?? []}
          onChange={(value) => setDiet(value as string)}
          placeholder="Select diet"
          icon="restaurant-outline"
        />

        <SelectField
          label="Smoking"
          value={smoke}
          options={dropdowns.habit ?? []}
          onChange={(value) => setSmoke(value as string)}
          placeholder="Select smoking habit"
          icon="flame-outline"
        />

        <SelectField
          label="Drinking"
          value={drink}
          options={dropdowns.habit ?? []}
          onChange={(value) => setDrink(value as string)}
          placeholder="Select drinking habit"
          icon="wine-outline"
        />

        <InterestsInput
          label="Interests"
          value={hobbies}
          onChange={setHobbies}
          placeholder="e.g. Travelling"
          helperText="Type an interest and tap + to add it."
          maxCount={10}
        />
      </View>
    </EditProfileShell>
  );
}
