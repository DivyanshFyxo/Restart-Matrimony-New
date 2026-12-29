import { zodResolver } from "@hookform/resolvers/zod";
import { router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { useController, useForm } from "react-hook-form";
import { BackHandler, Keyboard, View } from "react-native";

import { getFormErrorMessage } from "@/api/errors";
import { FieldMessage, FormErrorBanner } from "@/components/ui/FieldMessage";
import { FormInput } from "@/components/ui/FormFields";
import { AuthButton } from "@/components/auth/AuthButton";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { AuthSwitch } from "@/components/auth/AuthSwitch";
import { ChoiceChips } from "@/components/auth/ChoiceChips";
import { DateField } from "@/components/auth/DateField";
import { PhoneField } from "@/components/auth/PhoneField";
import { StepProgress } from "@/components/auth/StepProgress";
import { STEP_SLIDE_MS } from "@/components/auth/StepSlider";
import { Doodle, type DoodleName } from "@/components/ui/Doodle";
import { COUNTRIES, DEFAULT_COUNTRY } from "@/constants/countries";
import { useRegister } from "@/hooks/useAuthFlow";
import { useTypingErrors } from "@/hooks/useTypingErrors";
import { useAppTheme } from "@/theme/useAppTheme";
import {
  signupSchema,
  type ProfileFor,
  type SignupValues,
} from "@/schemas/auth";

const PROFILE_OPTIONS: readonly { value: ProfileFor; label: string }[] = [
  { value: "SELF", label: "Myself" },
  { value: "BROTHER", label: "Brother" },
  { value: "DAUGHTER", label: "Daughter" },
  { value: "SISTER", label: "Sister" },
  { value: "UNCLE", label: "Uncle" },
  { value: "COUSIN", label: "Cousin" },
  { value: "SON", label: "Son" },
  { value: "FATHER", label: "Father" },
  { value: "MOTHER", label: "Mother" },
  { value: "AUNT", label: "Aunt" },
  { value: "RELATIVE", label: "Relative" },
  { value: "FRIEND", label: "Friend" },
  { value: "OTHER", label: "Other" },
];

/** Fields that must be right before leaving each step. */
const STEP_FIELDS = [["profileFor"], ["fullName", "dob"], ["phone"]] as const;

/** Answers with a fixed length can be checked as soon as they are typed. */
const isComplete = (name: keyof SignupValues, value: unknown) =>
  name === "profileFor" ||
  (name === "dob" && String(value).length === "DD/MM/YYYY".length) ||
  (name === "phone" &&
    String(value).length === COUNTRIES[DEFAULT_COUNTRY].maxLength);

function StepArt({ name, width }: { name: DoodleName; width: number }) {
  const { ms } = useAppTheme();
  return (
    <View style={{ alignItems: "center" }}>
      <Doodle name={name} width={ms(width)} />
    </View>
  );
}

export default function SignupScreen() {
  const register = useRegister();
  const form = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      profileFor: undefined,
      fullName: "",
      dob: "",
      countryIso: DEFAULT_COUNTRY,
      phone: "",
    },
    mode: "onSubmit",
    reValidateMode: "onSubmit",
  });
  const { control, handleSubmit, setFocus, getValues, trigger } = form;
  const checkOnBlur = useTypingErrors(form, isComplete);
  const profileFor = useController({ control, name: "profileFor" });
  const dob = useController({ control, name: "dob" });
  const phone = useController({ control, name: "phone" });
  const [step, setStep] = useState<{
    index: number;
    forward?: boolean;
  }>({ index: 0 });

  const goTo = (index: number) => {
    setStep((current) => ({ index, forward: index > current.index }));
  };

  // Type on in the new step once it has slid in, with the keyboard still open.
  // Going back, or on to a step that is filled already, closes it.
  useEffect(() => {
    if (step.forward === undefined) return;
    const field = ([null, "fullName", "phone"] as const)[step.index];
    if (!step.forward || !field || getValues(field)) {
      Keyboard.dismiss();
      return;
    }
    const id = setTimeout(() => setFocus(field), STEP_SLIDE_MS + 40);
    return () => clearTimeout(id);
  }, [step, getValues, setFocus]);

  // `from` ignores a second tap on a step that is already sliding away.
  const goNext = async (from: number) => {
    const fields = STEP_FIELDS[from];
    if (from !== step.index || !fields) return;
    if (await trigger(fields, { shouldFocus: true })) goTo(from + 1);
  };

  const goBack = () => {
    if (register.isPending) return;
    if (step.index > 0) {
      register.reset();
      goTo(step.index - 1);
    } else if (router.canGoBack()) router.back();
    else router.replace("/welcome");
  };

  // Android's back button goes one step back too.
  useFocusEffect(
    useCallback(() => {
      if (step.index === 0) return;
      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        () => {
          if (!register.isPending) {
            setStep(({ index }) => ({ index: index - 1, forward: false }));
          }
          return true;
        },
      );
      return () => subscription.remove();
    }, [step.index, register.isPending]),
  );

  const onSubmit = () => {
    void handleSubmit((values) => {
      register.mutate(values, {
        onSuccess: (res) =>
          router.push({
            pathname: "/verifySignup",
            params: {
              phone: res.phone,
              userId: res.userId,
              purpose: res.purpose,
              resendIn: String(res.resendInSeconds ?? 60),
            },
          }),
      });
    })();
  };

  const forSelf = profileFor.field.value === "SELF";
  const relation = PROFILE_OPTIONS.find(
    ({ value }) => value === profileFor.field.value,
  )?.label.toLowerCase();
  const them =
    !relation || profileFor.field.value === "OTHER"
      ? "them"
      : `your ${relation}`;

  const steps = [
    {
      title: "Who is this profile for?",
      description: "You can sign up for yourself or for someone close to you.",
      art: <StepArt name="couple-bench" width={156} />,
      children: (
        <View style={{ gap: 20 }}>
          <View>
            <ChoiceChips
              options={PROFILE_OPTIONS}
              value={profileFor.field.value}
              onChange={profileFor.field.onChange}
              accessibilityLabel="Who is this profile for"
            />
            <FieldMessage error={profileFor.fieldState.error?.message} />
          </View>
          <AuthButton title="Continue" onPress={() => void goNext(0)} />
        </View>
      ),
    },
    {
      title: forSelf ? "Tell us about you" : `Tell us about ${them}`,
      description: "This is how matches will know the profile.",
      art: <StepArt name="invite" width={132} />,
      children: (
        <View style={{ gap: 16 }}>
          <FormInput
            pill
            control={control}
            name="fullName"
            label="Full name"
            placeholder="Enter Your Full Name"
            autoCapitalize="words"
            autoComplete={forSelf ? "name" : "off"}
            textContentType={forSelf ? "name" : "none"}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => setFocus("dob")}
            onBlur={() => checkOnBlur("fullName")}
            accessibilityLabel="Full name"
          />
          <DateField
            pill
            value={dob.field.value}
            onChange={dob.field.onChange}
            onBlur={() => {
              dob.field.onBlur();
              checkOnBlur("dob");
            }}
            inputRef={dob.field.ref}
            error={dob.fieldState.error?.message}
            onSubmitEditing={() => void goNext(1)}
          />
          <View className="mt-1">
            <AuthButton title="Continue" onPress={() => void goNext(1)} />
          </View>
        </View>
      ),
    },
    {
      title: "Your mobile number",
      description: "We will text you a one-time code to confirm it.",
      art: <StepArt name="chat" width={104} />,
      children: (
        <>
          <FormErrorBanner
            message={register.isError ? getFormErrorMessage(register.error) : null}
          />
          <View style={{ gap: 20 }}>
            <PhoneField
              value={phone.field.value}
              onChangeText={(value) => {
                if (register.isError) register.reset();
                phone.field.onChange(value);
              }}
              onBlur={() => {
                phone.field.onBlur();
                checkOnBlur("phone");
              }}
              inputRef={phone.field.ref}
              error={phone.fieldState.error?.message}
              returnKeyType="go"
              onSubmitEditing={onSubmit}
            />
            <AuthButton
              title={register.isPending ? "Creating account" : "Create account"}
              loading={register.isPending}
              onPress={onSubmit}
            />
          </View>
        </>
      ),
    },
  ];

  return (
    <>
      {/* Swiping back would leave signup and lose the answers. */}
      <Stack.Screen options={{ gestureEnabled: step.index === 0 }} />
      <AuthScreen
        header={<StepProgress step={step.index} count={STEP_FIELDS.length} />}
        steps={steps}
        stepIndex={step.index}
        onBack={goBack}
        footer={
          <AuthSwitch
            question="Already have an account?"
            action="Log In"
            onPress={() => router.replace("/login")}
          />
        }
      />
    </>
  );
}
