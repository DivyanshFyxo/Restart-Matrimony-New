import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";

import { useMyProfile, useUpdateProfile } from "@/api/profile/hooks/useProfile";
import { UpdateProfileShell } from "@/components/editProfile";
import { TextArea } from "@/components/ui/TextArea";
import { useAppTheme } from "@/theme/useAppTheme";
import { successNotificationHaptic } from "@/utils/haptic";
import { notify } from "@/utils/notify";

export default function AboutMeStep() {
  const { spacing } = useAppTheme();
  const { data: profile } = useMyProfile();
  const updateProfile = useUpdateProfile();

  const [aboutMe, setAboutMe] = useState("");
  const [changed, setChanged] = useState(false);

  const hydratedRef = useRef(false);
  useEffect(() => {
    if (!profile || hydratedRef.current) return;
    hydratedRef.current = true;
    setAboutMe(profile.aboutMe ?? profile.about ?? profile.bio ?? "");
  }, [profile]);

  const handleSave = async () => {
    try {
      await updateProfile.mutateAsync({
        aboutMe: aboutMe.trim() || undefined,
      });
      successNotificationHaptic();
      notify("Saved", "Your bio has been updated.");
    } catch (error) {
      notify(
        "Could not save",
        error instanceof Error ? error.message : "Please try again.",
      );
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/profile");
  };

  return (
    <UpdateProfileShell
      title="About Me"
      nextLoading={updateProfile.isPending}
      hasChanges={changed}
      onCancel={() => router.back()}
      onSubmit={() => void handleSave()}
    >
      <View style={{ gap: spacing.lg }}>
        <TextArea
          value={aboutMe}
          onChangeText={(text) => {
            setChanged(true);
            setAboutMe(text);
          }}
          label="About Me"
          placeholder="Tell us about yourself…"
          numberOfLines={6}
          maxLength={600}
          minRows={5}
          maxRows={10}
        />
      </View>
    </UpdateProfileShell>
  );
}
