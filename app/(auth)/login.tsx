import { zodResolver } from "@hookform/resolvers/zod";
import { router } from "expo-router";
import { useState } from "react";
import { useController, useForm } from "react-hook-form";
import { View } from "react-native";
import { getFormErrorMessage } from "@/api/errors";
import { FormErrorBanner } from "@/components/ui/FieldMessage";
import { AuthArt } from "@/components/auth/AuthArt";
import { AuthButton } from "@/components/auth/AuthButton";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { AuthSwitch } from "@/components/auth/AuthSwitch";
import { PhoneField } from "@/components/auth/PhoneField";
import { COUNTRIES, DEFAULT_COUNTRY } from "@/constants/countries";
import { useRequestLoginOtp } from "@/hooks/useAuthFlow";
import { useTypingErrors } from "@/hooks/useTypingErrors";
import { phoneLoginSchema, type PhoneLoginValues } from "@/schemas/auth";

function OtpLoginForm({
  onSuccess,
}: {
  onSuccess: (params: {
    phone: string;
    userId: string;
    resendInSeconds?: number;
  }) => void;
}) {
  const requestOtp = useRequestLoginOtp();
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const form = useForm<PhoneLoginValues>({
    resolver: zodResolver(phoneLoginSchema),
    defaultValues: { countryIso: DEFAULT_COUNTRY, phone: "" },
    mode: "onSubmit",
    reValidateMode: "onSubmit",
  });
  const { control, handleSubmit } = form;
  const checkOnBlur = useTypingErrors(
    form,
    (name, value) =>
      name === "phone" &&
      String(value).length === COUNTRIES[DEFAULT_COUNTRY].maxLength,
  );
  const phone = useController({ control, name: "phone" });

  const onSubmit = () => {
    void handleSubmit(async (values) => {
      setErrorMessage(null);
      setSubmitting(true);
      try {
        const res = await requestOtp.mutateAsync(values);
        onSuccess({
          phone: res.phone,
          userId: res.userId,
          resendInSeconds: res.resendInSeconds,
        });
      } catch (error: unknown) {
        setErrorMessage(getFormErrorMessage(error));
      } finally {
        setSubmitting(false);
      }
    })();
  };

  return (
    <>
      <FormErrorBanner message={errorMessage} />
      <View style={{ gap: 20 }}>
        <PhoneField
          // label="Mobile number"
          helperText="We will text you a one-time code."
          value={phone.field.value}
          onChangeText={(value) => {
            setErrorMessage(null);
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
          title={submitting ? "Sending code" : "Send code"}
          loading={submitting}
          onPress={onSubmit}
        />
      </View>
    </>
  );
}

export default function LoginScreen() {
  const handleOtpSuccess = (params: {
    phone: string;
    userId: string;
    resendInSeconds?: number;
  }) => {
    router.push({
      pathname: "/verify",
      params: {
        phone: params.phone,
        userId: params.userId,
        purpose: "login",
        resendIn: String(params.resendInSeconds ?? 60),
      },
    });
  };

  return (
    <AuthScreen
      title="Welcome back"
      description="Good to see you again. Log in to pick up where you left off."
      art={<AuthArt />}
      footer={
        <AuthSwitch
          question="New here?"
          action="Sign Up"
          onPress={() => router.replace("/signup")}
        />
      }
    >
      <OtpLoginForm onSuccess={handleOtpSuccess} />
    </AuthScreen>
  );
}
