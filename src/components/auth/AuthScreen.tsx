import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/IconButton';
import { Logo } from '@/components/brand/Logo';

import { GridBackdrop } from './GridBackdrop';

type AuthScreenProps = {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  showBack?: boolean;
  onBack?: () => void;
};

export function AuthScreen({ title, description, children, footer, showBack = true, onBack }: AuthScreenProps) {
  const insets = useSafeAreaInsets();

  const handleBack = () => {
    if (onBack) return onBack();
    if (router.canGoBack()) router.back();
    else router.replace('/welcome');
  };

  return (
    <View className="flex-1 bg-surface dark:bg-night">
      <GridBackdrop />
      <KeyboardAvoidingView className="flex-1" behavior="padding">
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }}
          contentContainerClassName="px-6"
        >
          <View className="h-11 justify-center">
            {showBack ? (
              <IconButton icon="chevron-back" accessibilityLabel="Go back" onPress={handleBack} />
            ) : null}
          </View>

          <Animated.View entering={FadeInDown.delay(120).duration(420)} style={{ alignItems: 'center' }}>
            <Logo size={64} />
            <Text className="mt-1.5 font-poppins-semibold text-[13px] text-primary">Restart Matrimony</Text>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(120).duration(420)} style={{ marginTop: 36 }}>
            <Text accessibilityRole="header" className="font-poppins-semibold text-[22px] text-ink dark:text-night-text">
              {title}
            </Text>
            {description ? (
              <Text className="mt-1.5 font-poppins text-[13px] leading-5 text-ink-muted dark:text-night-muted">
                {description}
              </Text>
            ) : null}
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(220).duration(420)} style={{ marginTop: 28 }}>
            {children}
          </Animated.View>

          <View className="min-h-8 flex-1" />

          {footer ? <Animated.View entering={FadeInDown.delay(320).duration(420)}>{footer}</Animated.View> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
