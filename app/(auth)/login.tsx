import { zodResolver } from "@hookform/resolvers/zod";
import { router } from "expo-router";
import { useState } from "react";
import { useController, useForm } from "react-hook-form";
import { Text, View } from "react-native";
import { getErrorMessage } from "@/api/errors";
import { Button } from "@/components/ui/Button";
import { FormErrorBanner } from "@/components/ui/FieldMessage";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { PhoneField } from "@/components/auth/PhoneField";
import {
  showSocialComingSoon,
  SocialAuthRow,
} from "@/components/auth/SocialAuthRow";
import { DEFAULT_COUNTRY } from "@/constants/countries";
import { useRequestLoginOtp } from "@/hooks/useAuthFlow";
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

  const { control, handleSubmit } = useForm<PhoneLoginValues>({
    resolver: zodResolver(phoneLoginSchema),
    defaultValues: { countryIso: DEFAULT_COUNTRY, phone: "" },
    mode: "onTouched",
  });
  const country = useController({ control, name: "countryIso" });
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
        setErrorMessage(getErrorMessage(error));
      } finally {
        setSubmitting(false);
      }
    })();
  };

  return (
    <>
      <FormErrorBanner message={errorMessage} />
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
      <Button
        title="Send OTP"
        shape="rounded"
        elevated
        textClassName="font-poppins-semibold"
        loading={submitting}
        onPress={onSubmit}
      />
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
      title="Welcome Back"
      description="Sign in to your Restart Matrimony account to find your match."
      footer={
        <View style={{ gap: 16 }}>
          <View style={{ flexDirection: "row", justifyContent: "center" }}>
            <Text
              style={{
                fontFamily: "Poppins",
                fontSize: 13,
                color: "#888",
              }}
            >
              {"I Don't Have an Account "}
            </Text>
            <Text
              onPress={() => router.replace("/signup")}
              accessibilityRole="link"
              style={{
                fontFamily: "Poppins-Medium",
                fontSize: 13,
                color: "#FD595C",
                textDecorationLine: "underline",
              }}
            >
              Sign Up
            </Text>
          </View>
          {/* <SocialAuthRow onPress={showSocialComingSoon} disabled={false} /> */}
        </View>
      }
    >
      <View style={{ gap: 20 }}>
        <OtpLoginForm onSuccess={handleOtpSuccess} />
      </View>
    </AuthScreen>
  );
}
