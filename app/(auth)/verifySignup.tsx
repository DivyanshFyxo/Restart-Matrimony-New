import * as Haptics from 'expo-haptics';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { getErrorMessage } from '@/api/errors';
import { MOCK_OTP } from '@/api/mockAuth';
import { useChatbotStore } from '@/store/chatbotStore';
import { Button } from '@/components/ui/Button';
import { FieldMessage } from '@/components/ui/FieldMessage';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { OtpInput } from '@/components/auth/OtpInput';
import { env } from '@/config/env';
import { useResendOtp, useVerifyOtp } from '@/hooks/useAuthFlow';
import { formatSeconds, useCountdown } from '@/hooks/useCountdown';
import { OTP_LENGTH, type OtpPurpose } from '@/schemas/auth';

type VerifyParams = {
  phone?: string;
  userId?: string;
  purpose?: string;
  resendIn?: string;
};

function formatPhone(e164: string): string {
  // +91 98765 43210 style grouping for the last 10 digits; anything else is shown as-is.
  const match = /^(\+\d{1,3})(\d{5})(\d{5})$/.exec(e164);
  return match ? `${match[1]} ${match[2]} ${match[3]}` : e164;
}

export default function VerifyScreen() {
  const params = useLocalSearchParams<VerifyParams>();
  const phone = params.phone ?? '';
  const purpose: OtpPurpose = params.purpose === 'signup' ? 'signup' : 'login';
  const initialResend = Number(params.resendIn) > 0 ? Number(params.resendIn) : 60;

  const [code, setCode] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [resentNotice, setResentNotice] = useState(false);
  const lastSubmitted = useRef<string | null>(null);

  const verify = useVerifyOtp();
  const resend = useResendOtp();
  const { remaining, restart } = useCountdown(initialResend);
  const setPendingChatbot = useChatbotStore((s) => s.setPendingChatbot);

  const submit = (value: string) => {
    if (value.length !== OTP_LENGTH || verify.isPending) return;
    lastSubmitted.current = value;
    // Set flag synchronously before the mutation so the redirect in index.tsx
    // sees it before auth store triggers navigation to "/".
    if (purpose === 'signup') setPendingChatbot(true);
    verify.mutate(
      { phone, code: value, purpose },
      {
        onSuccess: () => {
          if (Platform.OS !== 'web') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        },
        onError: () => {
          if (Platform.OS !== 'web') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          // Reset the flag if verification fails.
          if (purpose === 'signup') setPendingChatbot(false);
          setShakeKey((k) => k + 1);
          setCode('');
        },
      },
    );
  };

  // Auto-submit once every digit is in (paste / SMS autofill included).
  useEffect(() => {
    if (code.length === OTP_LENGTH && lastSubmitted.current !== code) submit(code);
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
          setCode('');
          verify.reset();
          setResentNotice(true);
        },
      },
    );
  };

  if (!phone || !params.userId) return <Redirect href="/login" />;

  const errorMessage = verify.isError
    ? getErrorMessage(verify.error)
    : resend.isError
      ? getErrorMessage(resend.error)
      : undefined;

  return (
    <AuthScreen
      title="Validate Yourself"
      description={
        <>
          Enter the One Time Password shared to your registered phone number{' '}
          <Text className="font-poppins-medium text-ink dark:text-night-text">{formatPhone(phone)}</Text>.
        </>
      }
      footer={
        <View className="items-center">
          <Button
            title="Verify"
            shape="rounded"
            elevated
            textClassName="font-poppins-semibold"
            loading={verify.isPending}
            disabled={code.length !== OTP_LENGTH}
            onPress={() => submit(code)}
          />
          <Pressable
            onPress={() => router.back()}
            hitSlop={8}
            accessibilityRole="button"
            className="mt-3 px-6 py-2 active:opacity-60"
          >
            <Text className="font-poppins-medium text-[16px] text-primary">Cancel</Text>
          </Pressable>
        </View>
      }
    >
      <OtpInput
        value={code}
        onChange={(next) => {
          if (verify.isError) verify.reset();
          setCode(next);
        }}
        length={OTP_LENGTH}
        invalid={verify.isError}
        shakeKey={shakeKey}
        disabled={verify.isPending}
      />
      <FieldMessage error={errorMessage} />

      <View className="mt-6 flex-row flex-wrap items-center justify-center">
        <Text className="font-poppins text-[12px] text-ink-muted dark:text-night-muted">
          {remaining > 0 ? `You can resend the code after 1 minute ( ${formatSeconds(remaining)} ) ` : 'Didn’t get the code? '}
        </Text>
        <Pressable
          onPress={handleResend}
          disabled={remaining > 0 || resend.isPending}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityState={{ disabled: remaining > 0 }}
        >
          <Text
            className={`font-poppins-medium text-[12px] ${remaining > 0 ? 'text-primary/40' : 'text-primary underline'}`}
          >
            {resend.isPending ? 'Sending…' : 'Resend'}
          </Text>
        </Pressable>
      </View>

      {resentNotice && remaining > 0 ? (
        <Animated.View entering={FadeIn.duration(250)}>
          <Text className="mt-2 text-center font-poppins text-[12px] text-accent">A new code is on its way.</Text>
        </Animated.View>
      ) : null}

      {env.mockApi ? (
        <View className="mt-5 self-center rounded-full bg-accent-soft px-3 py-1 dark:bg-night-elevated">
          <Text className="font-poppins text-[11px] text-accent">Demo mode · use code {MOCK_OTP}</Text>
        </View>
      ) : null}
    </AuthScreen>
  );
}
