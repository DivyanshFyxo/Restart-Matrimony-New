import { router } from "expo-router";
import { View } from "react-native";

import { useProfileForm } from "@/hooks/useProfileForm";
import { useAppTheme } from "@/theme/useAppTheme";
import type { FormGroupId } from "@/utils/profileForm";

import { ProfileFormCards } from "./ProfileFormCards";
import { UpdateProfileShell } from "./UpdateProfileShell";

type UpdateGroupsScreenProps = {
  title: string;
  subtitle: string;
  /** Form cards to show. Nothing else is shown, checked or saved. */
  groups: readonly FormGroupId[];
};

const close = () => {
  if (router.canGoBack()) router.back();
  else router.replace("/(tabs)/profile");
};

/** Quick edit opened from a profile card. Returns to the profile when saved. */
export function UpdateGroupsScreen({
  title,
  subtitle,
  groups,
}: UpdateGroupsScreenProps) {
  const { spacing } = useAppTheme();
  const state = useProfileForm();

  const submit = async () => {
    if (await state.save(groups)) close();
  };

  return (
    <UpdateProfileShell
      title={title}
      subtitle={subtitle}
      nextLoading={state.saving}
      submitDisabled={!state.hydrated}
      hasChanges={false}
      onCancel={close}
      onSubmit={() => void submit()}
    >
      <View style={{ gap: spacing.lg }}>
        <ProfileFormCards groups={groups} state={state} />
      </View>
    </UpdateProfileShell>
  );
}
