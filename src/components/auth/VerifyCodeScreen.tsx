import { Ionicons } from "@expo/vector-icons";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { getErrorMessage } from "@/api/errors";
import { MOCK_OTP } from "@/api/mockAuth";
import { AuthButton } from "@/components/auth/AuthButton";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { CodeArt } from "@/components/auth/CodeArt";
import { OtpInput } from "@/components/auth/OtpInput";
import { FieldMessage } from "@/components/ui/FieldMessage";
import { env } from "@/config/env";
import { useResendOtp, useVerifyOtp } from "@/hooks/useAuthFlow";
import { formatSeconds, useCountdown } from "@/hooks/useCountdown";
import { OTP_LENGTH, type OtpPurpose } from "@/schemas/auth";
import { useChatbotStore } from "@/store/chatbotStore";
import { palette } from "@/theme/colors";
import {
  errorNotificationHaptic,
  successNotificationHaptic,
} from "@/utils/haptic";

type VerifyParams = { phone?: string; userId?: string; resendIn?: string };

function formatPhone(e164: string): string {
  // +91 98765 43210 style grouping for the last 10 digits; anything else is shown as-is.
  const match = /^(\+\d{1,3})(\d{5})(\d{5})$/.exec(e164);
  return match ? `${match[1]} ${match[2]} ${match[3]}` : e164;
}

/** Code entry shared by login and signup. */
export function VerifyCodeScreen({ purpose }: { purpose: OtpPurpose }) {
  const params = useLocalSearchParams<VerifyParams>();
  const phone = params.phone ?? "";
  const isSignup = purpose === "signup";
  const start = isSignup ? "/signup" : "/login";

  const [code, setCode] = useState("");
  const [shakeKey, setShakeKey] = useState(0);
  const [resent, setResent] = useState(false);
  const lastSubmitted = useRef<string | null>(null);

  const verify = useVerifyOtp();
  const resend = useResendOtp();
  const { remaining, restart } = useCountdown(Number(params.resendIn) || 60);
  const setPendingChatbot = useChatbotStore((s) => s.setPendingChatbot);
  const setOpensAfterSignIn = useChatbotStore((s) => s.setOpensAfterSignIn);

  const submit = (value: string) => {
    if (value.length !== OTP_LENGTH || verify.isPending) return;
    lastSubmitted.current = value;
    // Set before the request: the root layout reads both when the session starts.
    setOpensAfterSignIn(isSignup);
    if (isSignup) setPendingChatbot(true);
    verify.mutate(
      { phone, code: value, purpose },
      {
        // The root guard now sees a user and swaps (auth) for the app.
        onSuccess: () => successNotificationHaptic(),
        onError: () => {
          errorNotificationHaptic();
          if (isSignup) setPendingChatbot(false);
          setShakeKey((key) => key + 1);
          setCode("");
        },
      },
    );
  };

  // Submits by itself once every digit is in (paste / SMS autofill included).
  useEffect(() => {
    if (code.length === OTP_LENGTH && lastSubmitted.current !== code)
      submit(code);
    if (code.length < OTP_LENGTH) lastSubmitted.current = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- submit is recreated each render; code is the trigger.
  }, [code]);

  const handleResend = () => {
    if (remaining > 0 || resend.isPending) return;
    resend.mutate(
      { phone, purpose },
      {
        onSuccess: (res) => {
          restart(res.resendInSeconds ?? 60);
          setCode("");
          verify.reset();
          setResent(true);
        },
      },
    );
  };

  const goBack = () =>
    router.canGoBack() ? router.back() : router.replace(start);

  if (!phone || !params.userId) return <Redirect href={start} />;

  const errorMessage = verify.isError
    ? getErrorMessage(verify.error)
    : resend.isError
      ? getErrorMessage(resend.error)
      : undefined;
  const waiting = remaining > 0;

  return (
    <AuthScreen
      title="Enter the code"
      description={`We texted a ${OTP_LENGTH}-digit code to your number.`}
      art={<CodeArt />}
      onBack={goBack}
    >
      <Pressable
        onPress={goBack}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={`${formatPhone(phone)}. Change number`}
        className="min-h-[40px] flex-row items-center gap-2 self-start rounded-full border border-[#E4DAF5] bg-white px-4 active:opacity-70 dark:border-night-border dark:bg-night-surface"
      >
        <Text className="font-poppins-semibold text-[14px] text-ink dark:text-night-text">
          {formatPhone(phone)}
        </Text>
        <Ionicons name="pencil" size={14} color={palette.primary} />
      </Pressable>

      <View className="mt-6">
        <OtpInput
          value={code}
          onChange={(next) => {
            if (verify.isError) verify.reset();
            if (resend.isError) resend.reset();
            setCode(next);
          }}
          length={OTP_LENGTH}
          invalid={verify.isError}
          success={verify.isSuccess}
          shakeKey={shakeKey}
          disabled={verify.isPending || verify.isSuccess}
        />
        <FieldMessage error={errorMessage} />
      </View>

      <View className="mt-6">
        <AuthButton
          title={
            verify.isPending
              ? "Checking code"
              : isSignup
                ? "Verify and continue"
                : "Verify and log in"
          }
          loading={verify.isPending}
          disabled={code.length !== OTP_LENGTH}
          onPress={() => submit(code)}
        />
      </View>

      <Pressable
        onPress={handleResend}
        disabled={waiting || resend.isPending}
        accessibilityRole="button"
        accessibilityState={{ disabled: waiting, busy: resend.isPending }}
        className="mt-3 min-h-[44px] items-center justify-center active:opacity-60"
      >
        {/* Fixed-width digits, so the line does not shake every second. */}
        <Text
          style={{ fontVariant: ["tabular-nums"] }}
          className="font-poppins text-[14px] text-ink-muted dark:text-night-muted"
        >
          {resend.isPending ? (
            "Sending a new code"
          ) : waiting ? (
            `${resent ? "New code sent. Resend" : "Resend code"} in ${formatSeconds(remaining)}`
          ) : (
            <>
              No code yet?{" "}
              <Text className="font-poppins-semibold text-primary">
                Send it again
              </Text>
            </>
          )}
        </Text>
      </Pressable>

      {env.mockApi ? (
        <View className="mt-3 self-center rounded-full bg-accent-soft px-3 py-1 dark:bg-night-elevated">
          <Text className="font-poppins text-[11px] text-accent">
            Demo mode · use code {MOCK_OTP}
          </Text>
        </View>
      ) : null}
    </AuthScreen>
  );
}
