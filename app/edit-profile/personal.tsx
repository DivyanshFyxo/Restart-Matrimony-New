import Animated, { FadeIn } from "react-native-reanimated";
import { View } from "react-native";

import { EditProfileShell } from "@/components/editProfile";
import { CustomInput } from "@/components/ui/CustomInput";
import { SelectField } from "@/components/ui/SelectField";
import { ChoiceChips } from "@/components/auth/ChoiceChips";
import { AppText } from "@/components/ui/AppText";
import { useSystemArtifact } from "@/api/meta/hooks/useSystemArtifact";
import { useStepSave } from "@/hooks/useStepSave";
import { PROFILE_STEPS, YES_NO } from "@/schemas/editProfile";
import { useAppTheme } from "@/theme/useAppTheme";

const STEP_INDEX = PROFILE_STEPS.findIndex((s) => s.id === "personal");
const TOTAL = PROFILE_STEPS.length;

export default function PersonalStep() {
  const { spacing } = useAppTheme();

  const maritalOptions = useSystemArtifact("marital-statuses");
  const familyStatusOptions = useSystemArtifact("family_status");
  const familyTypeOptions = useSystemArtifact("family_type");

  const {
    draft,
    errors,
    saving,
    setField,
    handleBack,
    handleCancel,
    handleSkip,
    handleSave,
  } = useStepSave("personal", (d) => {
    const countRaw = d.childrenCount;
    const childrenCount =
      typeof countRaw === "string" && countRaw.trim()
        ? Number(countRaw)
        : typeof countRaw === "number"
          ? countRaw
          : undefined;
    return {
      maritalStatus: d.maritalStatus as string | undefined,
      childrenCount:
        childrenCount && Number.isFinite(childrenCount)
          ? childrenCount
          : undefined,
      childrenLivingWith: d.childrenLivingWith as string | undefined,
      familyStatus: d.familyStatus as string | undefined,
      familyType: d.familyType as string | undefined,
      disability: d.disability as string | undefined,
    };
  });

  return (
    <EditProfileShell
      stepIndex={STEP_INDEX}
      totalSteps={TOTAL}
      icon="home-outline"
      title="Personal & Family"
      subtitle="Tell us about your family background and personal situation."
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
        <SelectField
          label="Marital status"
          required
          value={(draft.maritalStatus as string) ?? ""}
          options={maritalOptions}
          onChange={(v) => setField("maritalStatus", v as string)}
          icon="heart-outline"
          error={errors.maritalStatus}
        />

        <CustomInput
          label="Number of children"
          value={String(draft.childrenCount ?? "")}
          onChangeText={(text) => setField("childrenCount", text)}
          error={errors.childrenCount}
          placeholder="0"
          icon="people-outline"
          keyboardType="number-pad"
          maxLength={2}
        />

        <View style={{ gap: spacing.sm }}>
          <AppText variant="bodyMedium">
            Do your children live with you?
          </AppText>
          <ChoiceChips
            options={YES_NO}
            value={draft.childrenLivingWith as string}
            onChange={(v) => setField("childrenLivingWith", v)}
            accessibilityLabel="Do your children live with you"
          />
          {errors.childrenLivingWith ? (
            <AppText variant="caption" color="danger">
              {errors.childrenLivingWith}
            </AppText>
          ) : null}
        </View>

        <SelectField
          label="Family status"
          value={(draft.familyStatus as string) ?? ""}
          options={familyStatusOptions}
          onChange={(v) => setField("familyStatus", v as string)}
          icon="business-outline"
          error={errors.familyStatus}
        />

        <SelectField
          label="Family type"
          value={(draft.familyType as string) ?? ""}
          options={familyTypeOptions}
          onChange={(v) => setField("familyType", v as string)}
          icon="people-circle-outline"
          error={errors.familyType}
        />

        <View style={{ gap: spacing.sm }}>
          <AppText variant="bodyMedium">Do you have a disability?</AppText>
          <ChoiceChips
            options={YES_NO}
            value={draft.disability as string}
            onChange={(v) => setField("disability", v)}
            accessibilityLabel="Do you have a disability"
          />
          {errors.disability ? (
            <AppText variant="caption" color="danger">
              {errors.disability}
            </AppText>
          ) : null}
        </View>
      </Animated.View>
    </EditProfileShell>
  );
}
