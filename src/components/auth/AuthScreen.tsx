import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import { Text, View } from "react-native";
import {
  KeyboardAwareScrollView,
  useReanimatedKeyboardAnimation,
} from "react-native-keyboard-controller";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { IconButton } from "@/components/ui/IconButton";

import { GridBackdrop } from "./GridBackdrop";
import { StepSlider } from "./StepSlider";

const GUTTER = 24;

type AuthContentProps = {
  title: string;
  description?: ReactNode;
  /** Drawing above the title. Folds away while the keyboard is open. */
  art?: ReactNode;
  children: ReactNode;
};

type AuthScreenProps = {
  footer?: ReactNode;
  /** Shown in the middle of the top bar, e.g. the progress of a form. */
  header?: ReactNode;
  showBack?: boolean;
  onBack?: () => void;
} & (
  | (AuthContentProps & { steps?: undefined })
  /** A form in several steps, which slide from one to the next. */
  | { steps: readonly AuthContentProps[]; stepIndex: number }
);

/**
 * Drawing, title and form of one page or step. With the keyboard open the
 * drawing fades and the form glides up into its place, frame by frame. Only
 * transforms move, so nothing is laid out again and nothing can jump.
 */
function AuthContent({ title, description, art, children }: AuthContentProps) {
  const { progress } = useReanimatedKeyboardAnimation();
  const [artHeight, setArtHeight] = useState(0);

  const artStyle = useAnimatedStyle(() => ({
    // Gone by halfway, before the title reaches it.
    opacity: interpolate(
      progress.get(),
      [0, 0.5],
      [1, 0],
      Extrapolation.CLAMP,
    ),
    transform: [{ scale: interpolate(progress.get(), [0, 1], [1, 0.8]) }],
  }));
  const formStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -artHeight * progress.get() }],
  }));

  return (
    <>
      {art ? (
        <Animated.View
          className="mt-5"
          style={artStyle}
          onLayout={(event) => setArtHeight(event.nativeEvent.layout.height)}
        >
          {art}
        </Animated.View>
      ) : null}

      <Animated.View className={art ? "mt-6" : "mt-3"} style={formStyle}>
        <Text
          accessibilityRole="header"
          className="font-poppins-bold text-[28px] leading-[36px] text-ink dark:text-night-text"
        >
          {title}
        </Text>
        {description ? (
          <Text className="mt-1.5 font-poppins text-[14px] leading-[21px] text-ink-muted dark:text-night-muted">
            {description}
          </Text>
        ) : null}

        <View className="mt-5">{children}</View>
      </Animated.View>
    </>
  );
}

/** Shell of the login, signup and code screens. The page slide is the only entrance. */
export function AuthScreen({
  footer,
  header,
  showBack = true,
  onBack,
  ...content
}: AuthScreenProps) {
  const insets = useSafeAreaInsets();

  const handleBack = () => {
    if (onBack) return onBack();
    if (router.canGoBack()) router.back();
    else router.replace("/welcome");
  };

  return (
    <View className="flex-1 bg-surface dark:bg-night">
      <GridBackdrop />
      <KeyboardAwareScrollView
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: insets.top + 8,
          paddingBottom: insets.bottom + 12,
          paddingHorizontal: GUTTER,
        }}
      >
        <View className="h-11 items-center justify-center">
          {header}
          {showBack ? (
            <View className="absolute left-0">
              <IconButton
                icon="chevron-back"
                accessibilityLabel="Go back"
                onPress={handleBack}
              />
            </View>
          ) : null}
        </View>

        {content.steps ? (
          <StepSlider
            index={content.stepIndex}
            gutter={GUTTER}
            steps={content.steps.map((step, i) => (
              <AuthContent key={i} {...step} />
            ))}
          />
        ) : (
          <AuthContent {...content} />
        )}

        <View className="min-h-5 flex-1" />

        {footer}
      </KeyboardAwareScrollView>
    </View>
  );
}
