import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";

import { useMyProfile, useUpdateProfile } from "@/api/profile/hooks/useProfile";
import { InterestsInput, UpdateProfileShell } from "@/components/editProfile";
import { useAppTheme } from "@/theme/useAppTheme";
import { successNotificationHaptic } from "@/utils/haptic";
import { notify } from "@/utils/notify";

export default function IntrestInfo() {
  const { spacing } = useAppTheme();
  const { data: profile } = useMyProfile();
  const updateProfile = useUpdateProfile();

  const [interests, setInterests] = useState<string[]>([]);
  const [changed, setChanged] = useState(false);

  const hydratedRef = useRef(false);
  useEffect(() => {
    if (!profile || hydratedRef.current) return;
    hydratedRef.current = true;
    setInterests(
      profile.interests?.length
        ? profile.interests
        : profile.hobbies
          ? profile.hobbies.split(",").map((s) => s.trim()).filter(Boolean)
          : [],
    );
  }, [profile]);

  const handleSave = async () => {
    try {
      await updateProfile.mutateAsync({
        interests: interests.length ? interests : undefined,
        hobbies: interests.length ? interests.join(", ") : undefined,
      });
      successNotificationHaptic();
    } catch (error) {
      notify(
        "Could not save interests",
        error instanceof Error ? error.message : "Please try again.",
      );
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/profile");
  };

  return (
    <UpdateProfileShell
      title="Interests"
      nextLoading={updateProfile.isPending}
      hasChanges={changed}
      onCancel={() => router.back()}
      onSubmit={() => void handleSave()}
    >
      <View style={{ gap: spacing.lg }}>
        <InterestsInput
          label="Your interests"
          value={interests}
          onChange={(next) => {
            setChanged(true);
            setInterests(next);
          }}
          placeholder="e.g. Travelling"
          helperText="Type an interest and tap + to add it."
          maxCount={15}
        />
      </View>
    </UpdateProfileShell>
  );
}
