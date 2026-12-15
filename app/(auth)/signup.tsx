import { zodResolver } from "@hookform/resolvers/zod";
import { router } from "expo-router";
import { useController, useForm } from "react-hook-form";
import { Text, View } from "react-native";

import { getErrorMessage } from "@/api/errors";
import { Button } from "@/components/ui/Button";
import { FieldMessage, FormErrorBanner } from "@/components/ui/FieldMessage";
import { FormInput } from "@/components/ui/FormFields";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { ChoiceChips } from "@/components/auth/ChoiceChips";
import { DateField } from "@/components/auth/DateField";
import { MatchmakerBubble } from "@/components/auth/MatchmakerBubble";
import { PhoneField } from "@/components/auth/PhoneField";
import {
  showSocialComingSoon,
  SocialAuthRow,
} from "@/components/auth/SocialAuthRow";
import { DEFAULT_COUNTRY } from "@/constants/countries";
import { useRegister } from "@/hooks/useAuthFlow";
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

export default function SignupScreen() {
  const register = useRegister();
  const { control, handleSubmit, setFocus, getValues } = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      profileFor: undefined,
      fullName: "",
      dob: "",
      countryIso: DEFAULT_COUNTRY,
      phone: "",
    },
    mode: "onTouched",
  });
  const profileFor = useController({ control, name: "profileFor" });
  const dob = useController({ control, name: "dob" });
  const country = useController({ control, name: "countryIso" });
  const phone = useController({ control, name: "phone" });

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

  return (
    <AuthScreen
      title="Create Your Profile"
      footer={
        <View>
          <Button
            title="Create Account"
            shape="rounded"
            elevated
            textClassName="font-poppins-semibold"
            loading={register.isPending}
            onPress={onSubmit}
          />
          <View className="mt-4 flex-row justify-center">
            <Text className="font-poppins text-[13px] text-ink dark:text-night-text">
              Already have an account?{" "}
            </Text>
            <Text
              onPress={() => router.replace("/login")}
              accessibilityRole="link"
              className="font-poppins-medium text-[13px] text-primary underline"
            >
              Log In
            </Text>
          </View>
          {/* <SocialAuthRow
            onPress={showSocialComingSoon}
            disabled={register.isPending}
          /> */}
        </View>
      }
    >
      <FormErrorBanner
        message={register.isError ? getErrorMessage(register.error) : null}
      />

      <MatchmakerBubble message="Hello👋 I’m your match maker AI. For whom are you creating this profile?">
        {(revealed) => (
          <ChoiceChips
            options={PROFILE_OPTIONS}
            value={profileFor.field.value}
            onChange={(value) => {
              profileFor.field.onChange(value);
              if (!getValues("fullName"))
                setTimeout(() => setFocus("fullName"), 150);
            }}
            animateIn={revealed}
            accessibilityLabel="Who is this profile for"
          />
        )}
      </MatchmakerBubble>
      <FieldMessage error={profileFor.fieldState.error?.message} />

      <View className="mt-5 gap-4">
        <FormInput
          control={control}
          name="fullName"
          placeholder="Your Full Name"
          autoCapitalize="words"
          autoComplete="name"
          textContentType="name"
          returnKeyType="next"
          onSubmitEditing={() => setFocus("dob")}
          accessibilityLabel="Full name"
        />

        <DateField
          value={dob.field.value}
          onChange={dob.field.onChange}
          onBlur={dob.field.onBlur}
          inputRef={dob.field.ref}
          error={dob.fieldState.error?.message}
          onSubmitEditing={() => setFocus("phone")}
        />

        <PhoneField
          countryIso={country.field.value}
          onCountryChange={country.field.onChange}
          value={phone.field.value}
          onChangeText={phone.field.onChange}
          onBlur={phone.field.onBlur}
          inputRef={phone.field.ref}
          error={phone.fieldState.error?.message}
          returnKeyType="go"
          onSubmitEditing={onSubmit}
        />
      </View>
    </AuthScreen>
  );
}
