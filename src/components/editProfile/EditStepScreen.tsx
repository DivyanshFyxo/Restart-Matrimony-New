import { router, useLocalSearchParams } from "expo-router";
import { View } from "react-native";

import { useProfileForm } from "@/hooks/useProfileForm";
import { useAppTheme } from "@/theme/useAppTheme";
import { SECTION_GROUPS, type FormSectionId } from "@/utils/profileForm";
import { PROFILE_SECTIONS, type ProfileSectionId } from "@/utils/profileStrength";

import { EditProfileShell } from "./EditProfileShell";
import { ProfileFormCards } from "./ProfileFormCards";

const nextSection = (section: FormSectionId): ProfileSectionId => {
  const index = PROFILE_SECTIONS.findIndex((item) => item.id === section);
  return PROFILE_SECTIONS[index + 1]?.id ?? "photos";
};

/** One step of the edit-profile flow: saves its section, then opens the next. */
export function EditStepScreen({ section }: { section: FormSectionId }) {
  const groups = SECTION_GROUPS[section];
  const { spacing } = useAppTheme();
  const { source } = useLocalSearchParams<{ source?: string }>();
  const state = useProfileForm();

  // Push, so Back (button, swipe or hardware) returns to the previous step and
  // finally to where editing was opened from.
  const open = (target: ProfileSectionId) =>
    router.push(`/edit-profile/${target}`);

  const selectSection = async (target: ProfileSectionId) => {
    // Keep edits when jumping between steps.
    if (state.isDirty(groups) && !(await state.save(groups))) return;
    open(target);
  };

  const saveAndContinue = async () => {
    if (!(await state.save(groups))) return;
    if (source === "profile") router.dismissTo("/(tabs)/profile");
    else open(nextSection(section));
  };

  return (
    <EditProfileShell
      section={section}
      nextLabel={state.isDirty(groups) ? "Save & continue" : "Continue"}
      nextLoading={state.saving}
      nextDisabled={!state.hydrated}
      onSelectSection={(target) => void selectSection(target)}
      onSkip={() => open(nextSection(section))}
      onNext={() => void saveAndContinue()}
    >
      <View style={{ gap: spacing.lg }}>
        <ProfileFormCards groups={groups} state={state} />
      </View>
    </EditProfileShell>
  );
}
