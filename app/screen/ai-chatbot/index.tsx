import Ionicons from "@expo/vector-icons/Ionicons";
import { useQueryClient } from "@tanstack/react-query";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  memo,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { type AiQuestion } from "@/api/aiChat";
import { AppText } from "@/components/ui/AppText";
import { queryKeys } from "@/hooks/queries/queryKeys";
import { type AiChatMessage, useAiChat } from "@/hooks/useAiChat";
import { useChatbotStore } from "@/store/chatbotStore";
import { palette } from "@/theme/colors";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";
import { notify } from "@/utils/notify";
import { PressableOpacity } from "@/components/ui/PressableOpacity";

const AVATAR = 32;
const OPTION_LETTERS = "ABCDEFGHIJKL";
const MAX_ANSWER_LENGTH = 500;

/* ------------------------------------------------------------------ */
/* Entrance animations: short fade + small rise, eased, no bounce      */
/* ------------------------------------------------------------------ */

const EASE_OUT = Easing.bezier(0.22, 1, 0.36, 1);

function makeEnter(opts: {
  y: number;
  x?: number;
  duration: number;
  delay?: number;
}) {
  const { y, x = 0, duration, delay = 0 } = opts;
  return () => {
    "worklet";
    return {
      initialValues: {
        opacity: 0,
        transform: [{ translateY: y }, { translateX: x }],
      },
      animations: {
        opacity: withDelay(
          delay,
          withTiming(1, {
            duration: duration * 0.85,
            easing: Easing.out(Easing.quad),
          }),
        ),
        transform: [
          {
            translateY: withDelay(
              delay,
              withTiming(0, { duration, easing: EASE_OUT }),
            ),
          },
          {
            translateX: withDelay(
              delay,
              withTiming(0, { duration, easing: EASE_OUT }),
            ),
          },
        ],
      },
    };
  };
}

/** AI messages ease in from the left, a touch slower so replies feel considered. */
const ENTER_AI_MESSAGE = makeEnter({ y: 10, x: -8, duration: 300 });
/** Your own messages arrive quicker from the right. */
const ENTER_USER_MESSAGE = makeEnter({ y: 8, x: 8, duration: 220 });
/** Answer pickers, the completion card and the footer rise from below. */
const ENTER_PANEL = makeEnter({ y: 16, duration: 320 });

type InputMode = "scale" | "options" | "text" | "none";

/** Decides which input the current question needs. */
function getInputMode(
  question: AiQuestion | null,
  isComplete: boolean,
): InputMode {
  if (isComplete || !question) return "none";
  if (
    question.inputType === "likert" ||
    question.inputType === "rating_scale"
  ) {
    return "scale";
  }
  // Any question that ships options is answered by tapping one of them.
  if (question.options && question.options.length > 0) return "options";
  return "text";
}

/* ------------------------------------------------------------------ */
/* Small building blocks                                               */
/* ------------------------------------------------------------------ */

/**
 * Pressable that keeps layout out of its own style (only opacity), so the
 * layout always lives in the child View and is never lost.
 */
function Tap({
  onPress,
  disabled,
  label,
  children,
  hitSlop,
}: {
  onPress: () => void;
  disabled?: boolean;
  label: string;
  children: ReactNode;
  hitSlop?: number;
}) {
  return (
    <PressableOpacity
      onPress={onPress}
      disabled={disabled}
      hitSlop={hitSlop}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      pressedOpacity={0.75}
      style={{ opacity: disabled ? 0.45 : 1 }}
    >
      {children}
    </PressableOpacity>
  );
}

const FONT = {
  regular: "Poppins_400Regular",
  medium: "Poppins_500Medium",
  semi: "Poppins_600SemiBold",
  bold: "Poppins_700Bold",
} as const;

/** Brand coral to violet: the assistant's face and the progress line. */
const ORB_GRADIENT = [palette.primary, palette.accent] as const;
/** Violet only, so white text on top always stays readable. */
const ACTION_GRADIENT = [palette.accent, "#6D28D9"] as const;
/** Time for a tapped answer to show as selected before it is sent. */
const PICK_FEEDBACK_MS = 220;

/** Accent for small text: lifted in dark mode so it stays easy to read. */
function useAccentText() {
  const { colors, isDark } = useAppTheme();
  return isDark ? "#B79BFF" : colors.accent;
}

/** The assistant. A ring breathes around it while it is thinking. */
function AiOrb({
  size = AVATAR,
  thinking = false,
  icon = "sparkles",
}: {
  size?: number;
  thinking?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (thinking) {
      pulse.set(
        withRepeat(
          withTiming(1, { duration: 1300, easing: Easing.out(Easing.quad) }),
          -1,
          false,
        ),
      );
    } else {
      pulse.set(withTiming(0, { duration: 200 }));
    }
  }, [thinking, pulse]);

  const ringStyle = useAnimatedStyle(() => ({
    opacity: pulse.get() === 0 ? 0 : 0.45 * (1 - pulse.get()),
    transform: [{ scale: 1 + pulse.get() * 0.45 }],
  }));

  return (
    <View style={{ width: size, height: size }}>
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: "absolute",
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: palette.accent,
          },
          ringStyle,
        ]}
      />
      <LinearGradient
        colors={ORB_GRADIENT}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Ionicons name={icon} size={size * 0.47} color="#FFFFFF" />
      </LinearGradient>
    </View>
  );
}

/** Sets expectations before the first question. */
function ChatIntro() {
  const { colors } = useAppTheme();

  return (
    <Animated.View
      entering={ENTER_PANEL}
      style={{
        alignItems: "center",
        paddingHorizontal: 36,
        paddingTop: 12,
        paddingBottom: 28,
      }}
    >
      <AiOrb size={76} />
      <AppText
        accessibilityRole="header"
        align="center"
        style={{
          marginTop: 16,
          fontFamily: FONT.semi,
          fontSize: 21,
          lineHeight: 30,
          color: colors.text,
        }}
      >
        Let&apos;s find who fits your life
      </AppText>
      <AppText
        align="center"
        style={{
          marginTop: 4,
          fontSize: 14,
          lineHeight: 22,
          color: colors.textMuted,
        }}
      >
        There are no wrong answers. Take your time, and skip anything you would
        rather not share.
      </AppText>
    </Animated.View>
  );
}

/* ------------------------------------------------------------------ */
/* Typing indicator                                                    */
/* ------------------------------------------------------------------ */

function BounceDot({ delay, color }: { delay: number; color: string }) {
  const y = useSharedValue(0);

  useEffect(() => {
    y.set(
      withDelay(
        delay,
        withRepeat(
          withSequence(
            withTiming(-5, { duration: 280 }),
            withTiming(0, { duration: 280 }),
          ),
          -1,
          false,
        ),
      ),
    );
  }, [delay, y]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: y.get() }],
  }));

  return (
    <Animated.View
      style={[
        { width: 7, height: 7, borderRadius: 3.5, backgroundColor: color },
        style,
      ]}
    />
  );
}

function TypingBubble({ accent }: { accent: string }) {
  const { colors } = useAppTheme();

  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      accessibilityLabel="Restart AI is typing"
      style={{
        flexDirection: "row",
        alignItems: "flex-end",
        paddingHorizontal: 16,
        marginBottom: 16,
      }}
    >
      <View style={{ marginRight: 10 }}>
        <AiOrb thinking />
      </View>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 5,
          paddingHorizontal: 18,
          paddingVertical: 17,
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor: colors.cardBorder,
          borderRadius: 22,
          borderBottomLeftRadius: 6,
        }}
      >
        {[0, 140, 280].map((delay) => (
          <BounceDot key={delay} delay={delay} color={accent} />
        ))}
      </View>
    </Animated.View>
  );
}

/* ------------------------------------------------------------------ */
/* Message bubble                                                      */
/* ------------------------------------------------------------------ */

type BubbleProps = {
  msg: AiChatMessage;
  accent: string;
  /** Last bubble of a run from the same sender (shows avatar + tail). */
  isLastInGroup: boolean;
  /** The question waiting for an answer right now. */
  isActiveQuestion: boolean;
};

const MessageBubble = memo(function MessageBubble({
  msg,
  accent,
  isLastInGroup,
  isActiveQuestion,
}: BubbleProps) {
  const { colors } = useAppTheme();
  const isAi = msg.role === "ai";

  if (msg.role === "system") {
    return (
      <AppText
        align="center"
        style={{
          fontSize: 12.5,
          lineHeight: 19,
          color: colors.textMuted,
          marginBottom: 14,
          paddingHorizontal: 40,
        }}
      >
        {msg.text}
      </AppText>
    );
  }

  const text = (
    <AppText
      selectable
      style={{
        fontFamily: isActiveQuestion ? FONT.medium : FONT.regular,
        fontSize: 15.5,
        lineHeight: 24,
        color: isAi ? colors.text : "#FFFFFF",
      }}
    >
      {msg.text}
    </AppText>
  );
  const padding = { paddingHorizontal: 16, paddingVertical: 11 } as const;

  return (
    <Animated.View
      entering={isAi ? ENTER_AI_MESSAGE : ENTER_USER_MESSAGE}
      accessibilityLiveRegion={isAi ? "polite" : "none"}
      style={{
        flexDirection: "row",
        alignItems: "flex-end",
        justifyContent: isAi ? "flex-start" : "flex-end",
        paddingHorizontal: 16,
        marginBottom: isLastInGroup ? 16 : 5,
      }}
    >
      {isAi ? (
        <View style={{ width: AVATAR, marginRight: 10 }}>
          {isLastInGroup ? <AiOrb /> : null}
        </View>
      ) : null}

      {isAi ? (
        <View
          style={{
            ...padding,
            flexShrink: 1,
            maxWidth: "84%",
            backgroundColor: isActiveQuestion
              ? colors.accentSoft
              : colors.card,
            borderWidth: 1,
            borderColor: isActiveQuestion ? accent + "66" : colors.cardBorder,
            borderRadius: 22,
            borderBottomLeftRadius: isLastInGroup ? 6 : 22,
          }}
        >
          {text}
        </View>
      ) : (
        <LinearGradient
          colors={ACTION_GRADIENT}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            ...padding,
            maxWidth: "80%",
            borderRadius: 22,
            borderBottomRightRadius: isLastInGroup ? 6 : 22,
          }}
        >
          {text}
        </LinearGradient>
      )}
    </Animated.View>
  );
});

/* ------------------------------------------------------------------ */
/* Answer inputs                                                       */
/* ------------------------------------------------------------------ */

/** Shows the tapped answer as selected for a beat, then sends it once. */
function usePick(onSelect: (value: string, label: string) => void) {
  const [picked, setPicked] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const pick = (value: string, label: string) => {
    if (timer.current) return;
    selectionHaptic();
    setPicked(value);
    timer.current = setTimeout(() => onSelect(value, label), PICK_FEEDBACK_MS);
  };

  return { picked, pick };
}

/** Bigger circles at the ends: the stronger the feeling, the larger the target. */
const SCALE_STEPS = [
  { value: "1", size: 54 },
  { value: "2", size: 46 },
  { value: "3", size: 40 },
  { value: "4", size: 46 },
  { value: "5", size: 54 },
] as const;

function ScaleInput({
  accent,
  disabled,
  onSelect,
}: {
  accent: string;
  disabled: boolean;
  onSelect: (value: string, label: string) => void;
}) {
  const { colors } = useAppTheme();
  const { picked, pick } = usePick(onSelect);
  const accentText = useAccentText();

  const colorFor = (value: string) =>
    value < "3" ? colors.primary : value > "3" ? accent : colors.textMuted;

  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 8 }}>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        {SCALE_STEPS.map(({ value, size }) => {
          const active = picked === value;
          const color = colorFor(value);
          return (
            <View key={value} style={{ flex: 1 }}>
              <Tap
                label={`Rate ${value} out of 5`}
                disabled={disabled}
                onPress={() => pick(value, value)}
              >
                <View
                  style={{
                    height: 62,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <View
                    style={{
                      width: size,
                      height: size,
                      borderRadius: size / 2,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: active ? color : color + "1A",
                      borderWidth: 2,
                      borderColor: color,
                    }}
                  >
                    <AppText
                      maxFontSizeMultiplier={1.2}
                      style={{
                        fontFamily: FONT.semi,
                        fontSize: 17,
                        color: active ? "#FFFFFF" : colors.text,
                      }}
                    >
                      {value}
                    </AppText>
                  </View>
                </View>
              </Tap>
            </View>
          );
        })}
      </View>

      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          marginTop: 6,
        }}
      >
        <AppText
          style={{
            fontFamily: FONT.medium,
            fontSize: 12.5,
            color: colors.primary,
          }}
        >
          Strongly disagree
        </AppText>
        <AppText
          style={{ fontFamily: FONT.medium, fontSize: 12.5, color: accentText }}
        >
          Strongly agree
        </AppText>
      </View>
    </View>
  );
}

function OptionList({
  question,
  accent,
  disabled,
  onSelect,
}: {
  question: AiQuestion;
  accent: string;
  disabled: boolean;
  onSelect: (value: string, label: string) => void;
}) {
  const { colors } = useAppTheme();
  const { height } = useWindowDimensions();
  const { picked, pick } = usePick(onSelect);
  const accentText = useAccentText();
  const options = question.options ?? [];

  return (
    // Long lists scroll instead of squeezing the conversation away
    <ScrollView
      style={{ maxHeight: height * 0.4 }}
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingBottom: 8,
        paddingTop: 2,
        gap: 9,
      }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {options.map((opt, index) => {
        const active = picked === opt.value;
        const badge = /^[A-Za-z]$/.test(opt.value)
          ? opt.value.toUpperCase()
          : (OPTION_LETTERS[index] ?? String(index + 1));

        return (
          <Animated.View
            key={opt.value}
            entering={FadeInDown.delay(60 + Math.min(index, 6) * 45).duration(
              260,
            )}
          >
            <Tap
              label={opt.label}
              disabled={disabled}
              onPress={() => pick(opt.value, opt.label)}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 13,
                  minHeight: 56,
                  paddingLeft: 12,
                  paddingRight: 16,
                  paddingVertical: 11,
                  borderRadius: 18,
                  backgroundColor: active
                    ? colors.accentSoft
                    : colors.background,
                  borderWidth: 1.5,
                  borderColor: active ? accent : colors.border,
                }}
              >
                <View
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: active ? accent : colors.accentSoft,
                  }}
                >
                  {active ? (
                    <Ionicons name="checkmark" size={18} color="#FFFFFF" />
                  ) : (
                    <AppText
                      maxFontSizeMultiplier={1.2}
                      style={{
                        fontFamily: FONT.semi,
                        fontSize: 13,
                        color: accentText,
                      }}
                    >
                      {badge}
                    </AppText>
                  )}
                </View>

                <AppText
                  style={{
                    flex: 1,
                    fontFamily: FONT.medium,
                    fontSize: 14.5,
                    lineHeight: 21,
                    color: colors.text,
                  }}
                >
                  {opt.label}
                </AppText>
              </View>
            </Tap>
          </Animated.View>
        );
      })}
    </ScrollView>
  );
}

/* ------------------------------------------------------------------ */
/* Progress                                                            */
/* ------------------------------------------------------------------ */

function ProgressStrip({
  answered,
  total,
  percentage,
}: {
  answered: number;
  total: number;
  percentage: number;
}) {
  const { colors } = useAppTheme();
  const pct = Math.min(100, Math.max(0, percentage));
  const fill = useSharedValue(pct);

  useEffect(() => {
    fill.set(withTiming(pct, { duration: 600, easing: EASE_OUT }));
  }, [pct, fill]);

  const fillStyle = useAnimatedStyle(() => ({ width: `${fill.get()}%` }));

  return (
    <View style={{ marginTop: 14 }}>
      <View
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}
        style={{
          height: 6,
          borderRadius: 3,
          backgroundColor: colors.accent + "33",
          overflow: "hidden",
        }}
      >
        <Animated.View
          style={[
            { height: "100%", borderRadius: 3, overflow: "hidden" },
            fillStyle,
          ]}
        >
          <LinearGradient
            colors={ORB_GRADIENT}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{ flex: 1 }}
          />
        </Animated.View>
      </View>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          marginTop: 6,
        }}
      >
        <AppText style={{ fontSize: 12.5, color: colors.textMuted }}>
          Question {Math.min(answered + 1, total)} of {total}
        </AppText>
        <AppText
          style={{
            fontFamily: FONT.semi,
            fontSize: 12.5,
            color: colors.text,
            fontVariant: ["tabular-nums"],
          }}
        >
          {Math.round(pct)}%
        </AppText>
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Answer sheet                                                        */
/* ------------------------------------------------------------------ */

function useKeyboardOpen() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // iOS announces the keyboard early enough to move along with it.
    const ios = Platform.OS === "ios";
    const show = Keyboard.addListener(
      ios ? "keyboardWillShow" : "keyboardDidShow",
      () => setOpen(true),
    );
    const hide = Keyboard.addListener(
      ios ? "keyboardWillHide" : "keyboardDidHide",
      () => setOpen(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return open;
}

/** Rounded surface that holds everything needed to answer the question. */
function BottomSheet({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useAppTheme();
  // The keyboard already covers the home indicator area.
  const keyboardOpen = useKeyboardOpen();

  return (
    <Animated.View
      entering={ENTER_PANEL}
      style={{
        paddingTop: 14,
        paddingBottom: keyboardOpen ? 8 : insets.bottom + 8,
        backgroundColor: colors.card,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        borderWidth: 1,
        borderBottomWidth: 0,
        borderColor: colors.cardBorder,
        shadowColor: "#000000",
        shadowOpacity: isDark ? 0.4 : 0.08,
        shadowRadius: 20,
        shadowOffset: { width: 0, height: -6 },
        elevation: 12,
      }}
    >
      {children}
    </Animated.View>
  );
}

function SheetHeader({
  title,
  disabled,
  onSkip,
}: {
  title: string;
  disabled: boolean;
  onSkip: () => void;
}) {
  const { colors } = useAppTheme();
  const accentText = useAccentText();

  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingHorizontal: 20,
        marginBottom: 8,
      }}
    >
      <AppText
        style={{ fontFamily: FONT.semi, fontSize: 14, color: colors.text }}
      >
        {title}
      </AppText>
      <Tap
        label="Skip this question"
        onPress={onSkip}
        disabled={disabled}
        hitSlop={10}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 5,
            paddingVertical: 6,
          }}
        >
          <AppText
            style={{ fontFamily: FONT.semi, fontSize: 13.5, color: accentText }}
          >
            Skip
          </AppText>
          <Ionicons name="play-skip-forward" size={13} color={accentText} />
        </View>
      </Tap>
    </View>
  );
}

function RetryNotice({
  message,
  disabled,
  onRetry,
}: {
  message: string;
  disabled: boolean;
  onRetry: () => void;
}) {
  const { colors } = useAppTheme();

  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        marginHorizontal: 16,
        marginBottom: 12,
        paddingLeft: 14,
        paddingRight: 6,
        paddingVertical: 6,
        borderRadius: 18,
        backgroundColor: colors.danger + "1A",
        borderWidth: 1,
        borderColor: colors.danger + "55",
      }}
    >
      <Ionicons name="cloud-offline" size={18} color={colors.danger} />
      <AppText
        style={{ flex: 1, fontSize: 13, lineHeight: 19, color: colors.text }}
      >
        {message}
      </AppText>
      <Tap label="Try again" onPress={onRetry} disabled={disabled}>
        <View
          style={{
            minHeight: 44,
            justifyContent: "center",
            paddingHorizontal: 16,
            borderRadius: 22,
            backgroundColor: colors.card,
          }}
        >
          <AppText
            style={{ fontFamily: FONT.semi, fontSize: 13.5, color: colors.text }}
          >
            Try again
          </AppText>
        </View>
      </Tap>
    </View>
  );
}

function TextAnswer({
  isBusy,
  inputText,
  accent,
  onChangeText,
  onSend,
}: {
  isBusy: boolean;
  inputText: string;
  accent: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
}) {
  const { colors } = useAppTheme();
  const [focused, setFocused] = useState(false);
  const canSend = inputText.trim().length > 0 && !isBusy;

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "flex-end",
        gap: 6,
        marginHorizontal: 16,
        marginBottom: 6,
        padding: 5,
        borderRadius: 27,
        borderWidth: 1.5,
        borderColor: focused ? accent : colors.border,
        backgroundColor: colors.background,
      }}
    >
      <TextInput
        style={{
          flex: 1,
          minHeight: 44,
          maxHeight: 116,
          paddingHorizontal: 14,
          paddingTop: 11,
          paddingBottom: 11,
          fontSize: 15.5,
          color: colors.text,
          fontFamily: FONT.regular,
        }}
        placeholder="Type your answer…"
        placeholderTextColor={colors.textMuted}
        value={inputText}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        maxLength={MAX_ANSWER_LENGTH}
        multiline
        returnKeyType="send"
        submitBehavior="blurAndSubmit"
        onSubmitEditing={onSend}
        editable={!isBusy}
        accessibilityLabel="Your answer"
      />

      <Tap label="Send answer" onPress={onSend} disabled={!canSend}>
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: canSend ? accent : colors.border,
          }}
        >
          {isBusy ? (
            <ActivityIndicator size="small" color={colors.textMuted} />
          ) : (
            <Ionicons
              name="arrow-up"
              size={21}
              color={canSend ? "#FFFFFF" : colors.textMuted}
            />
          )}
        </View>
      </Tap>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Screen                                                              */
/* ------------------------------------------------------------------ */

export default function AiChatbotScreen() {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useAppTheme();
  const queryClient = useQueryClient();
  const setPendingChatbot = useChatbotStore((s) => s.setPendingChatbot);
  const setSessionId = useChatbotStore((s) => s.setSessionId);
  const accent = colors.accent;

  const params = useLocalSearchParams<{
    returnTo?: string | string[];
    userId?: string | string[];
    userName?: string | string[];
    userPhoto?: string | string[];
  }>();
  const first = (v?: string | string[]) =>
    Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
  const returnTo = first(params.returnTo);
  const returnUserId = first(params.userId);
  const returnUserName = first(params.userName);
  const returnUserPhoto = first(params.userPhoto);

  const [inputText, setInputText] = useState("");
  const [connectFailed, setConnectFailed] = useState(false);

  const {
    messages,
    listRef,
    sessionId: aiSessionId,
    currentQuestion,
    progress,
    isComplete,
    isTyping,
    isBusy,
    failedSend,
    startSession,
    submitAnswer,
    skipQuestion,
    retryFailedSend,
  } = useAiChat();

  const scrollToLatest = useCallback(() => {
    // Next frame: the native list has its new height by then.
    requestAnimationFrame(() =>
      listRef.current?.scrollToEnd({ animated: true }),
    );
  }, [listRef]);

  useEffect(() => {
    const shown = Keyboard.addListener("keyboardDidShow", scrollToLatest);
    return () => shown.remove();
  }, [scrollToLatest]);

  // Persist the sessionId to storage the first time it is set so the app can
  // resume or check completion status after a cold restart.
  useEffect(() => {
    if (aiSessionId) setSessionId(aiSessionId);
  }, [aiSessionId, setSessionId]);

  const connect = useCallback(async () => {
    setConnectFailed(false);
    try {
      await startSession("english");
    } catch {
      setConnectFailed(true);
      notify(
        "Could not connect",
        "Please check your connection and try again.",
      );
    }
  }, [startSession]);

  useEffect(() => {
    // Start the session once when the screen opens (`connectFailed` starts false).
    void startSession("english").catch(() => {
      setConnectFailed(true);
      notify(
        "Could not connect",
        "Please check your connection and try again.",
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goBack = useCallback(() => {
    selectionHaptic();
    // Answers given during this session change the Start/Retake label, even if
    // the questionnaire was closed before finishing.
    void queryClient.invalidateQueries({
      queryKey: queryKeys.matches.assessmentProgress(),
    });
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/home");
  }, [queryClient]);

  const handleDone = () => {
    selectionHaptic();
    setPendingChatbot(false);

    // The assessment has just been (re)computed — make every meter screen
    // reload it instead of serving the pre-assessment error from cache.
    void queryClient.invalidateQueries({
      queryKey: queryKeys.matches.restartMeter(),
    });
    void queryClient.invalidateQueries({
      queryKey: queryKeys.matches.assessmentProgress(),
    });
    void queryClient.invalidateQueries({
      queryKey: queryKeys.compatibility.all,
    });

    if (returnTo === "restart-meter") {
      if (router.canGoBack()) {
        // The meter screen is still mounted below this one and refetches
        // thanks to the invalidation above.
        router.back();
      } else {
        router.replace({
          pathname: "/screen/restart-meter",
          params: {
            ...(returnUserId ? { userId: returnUserId } : {}),
            ...(returnUserName ? { userName: returnUserName } : {}),
            ...(returnUserPhoto ? { userPhoto: returnUserPhoto } : {}),
          },
        });
      }
      return;
    }

    router.replace("/(tabs)/home");
  };

  const handleSend = () => {
    const text = inputText.trim();
    if (!text || isBusy) return;
    selectionHaptic();
    setInputText("");
    void submitAnswer(text).then((sent) => {
      // Give the typed words back so nobody has to write them twice.
      if (!sent) setInputText(text);
    });
  };

  const handleRetry = () => {
    selectionHaptic();
    const typed = inputText;
    setInputText("");
    // In a text question the field may have been edited since: send what it shows.
    const edited = typed.trim();
    const sending =
      mode === "text" && failedSend?.kind === "answer" && edited
        ? submitAnswer(edited)
        : retryFailedSend();
    void sending.then((sent) => {
      if (!sent) setInputText(typed);
    });
  };

  const handleOption = (value: string, label: string) => {
    void submitAnswer(value, label);
  };

  const mode = getInputMode(currentQuestion, isComplete);
  const activeQuestionText = isTyping ? null : (currentQuestion?.label ?? null);

  const statusText = isComplete
    ? "Profile complete"
    : isTyping
      ? "Typing…"
      : "Your personal matchmaker";

  const renderMessage = useCallback(
    ({ item, index }: { item: AiChatMessage; index: number }) => {
      const next = messages[index + 1];
      const isActiveQuestion =
        item.role === "ai" &&
        activeQuestionText === item.text &&
        !messages.slice(index + 1).some((m) => m.role !== "system");
      return (
        <MessageBubble
          msg={item}
          accent={accent}
          isLastInGroup={!next || next.role !== item.role}
          isActiveQuestion={isActiveQuestion}
        />
      );
    },
    [messages, accent, activeQuestionText],
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <LinearGradient
        pointerEvents="none"
        colors={[accent + (isDark ? "40" : "1F"), accent + "00"]}
        style={{ position: "absolute", top: 0, left: 0, right: 0, height: 340 }}
      />

      {/* ── Header ── */}
      <View
        style={{
          paddingTop: insets.top + 8,
          paddingBottom: 10,
          paddingHorizontal: 16,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <AiOrb
            size={44}
            thinking={isTyping}
            icon={isComplete ? "checkmark" : "sparkles"}
          />

          <View style={{ flex: 1 }}>
            <AppText
              accessibilityRole="header"
              style={{
                fontFamily: FONT.semi,
                fontSize: 18,
                lineHeight: 26,
                color: colors.text,
              }}
            >
              Restart AI
            </AppText>
            <AppText
              style={{
                fontSize: 12.5,
                lineHeight: 18,
                color: colors.textMuted,
              }}
            >
              {statusText}
            </AppText>
          </View>

          <Tap label="Close Restart AI" onPress={goBack} hitSlop={6}>
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: colors.card,
                borderWidth: 1,
                borderColor: colors.cardBorder,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name="close" size={21} color={colors.text} />
            </View>
          </Tap>
        </View>

        {progress && !isComplete ? (
          <ProgressStrip
            answered={progress.answered}
            total={progress.total}
            percentage={progress.percentage}
          />
        ) : null}
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* ── Conversation ── */}
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingTop: 16,
            paddingBottom: 8,
            flexGrow: 1,
          }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() =>
            listRef.current?.scrollToEnd({ animated: true })
          }
          // The answer sheet resizes the list; keep the question in view.
          onLayout={scrollToLatest}
          ListHeaderComponent={
            connectFailed || isComplete ? undefined : <ChatIntro />
          }
          ListEmptyComponent={
            <View
              style={{
                flex: 1,
                alignItems: "center",
                justifyContent: "center",
                gap: 12,
                paddingHorizontal: 32,
              }}
            >
              {connectFailed ? (
                <>
                  <Ionicons
                    name="cloud-offline-outline"
                    size={36}
                    color={colors.textMuted}
                  />
                  <AppText
                    style={{ textAlign: "center", color: colors.textMuted }}
                  >
                    We couldn&apos;t reach Restart AI.
                  </AppText>
                  <Tap label="Try again" onPress={() => void connect()}>
                    <View
                      style={{
                        paddingHorizontal: 22,
                        paddingVertical: 10,
                        borderRadius: 22,
                        backgroundColor: accent,
                      }}
                    >
                      <AppText style={{ color: "#FFFFFF", fontFamily: FONT.semi }}>
                        Try again
                      </AppText>
                    </View>
                  </Tap>
                </>
              ) : null}
            </View>
          }
          ListFooterComponent={
            <>
              {isTyping ? <TypingBubble accent={accent} /> : null}

              {isComplete ? (
                <Animated.View
                  entering={ENTER_PANEL}
                  style={{
                    alignItems: "center",
                    marginHorizontal: 16,
                    marginTop: 8,
                    marginBottom: 16,
                    paddingHorizontal: 24,
                    paddingVertical: 28,
                    borderRadius: 28,
                    backgroundColor: colors.accentSoft,
                    borderWidth: 1,
                    borderColor: accent + "40",
                  }}
                >
                  <AiOrb size={64} icon="heart" />
                  <AppText
                    align="center"
                    style={{
                      marginTop: 14,
                      fontFamily: FONT.semi,
                      fontSize: 20,
                      lineHeight: 28,
                      color: colors.text,
                    }}
                  >
                    Your profile is ready
                  </AppText>
                  <AppText
                    align="center"
                    style={{
                      marginTop: 4,
                      fontSize: 14,
                      lineHeight: 22,
                      color: colors.textMuted,
                    }}
                  >
                    Thanks for sharing. We&apos;ll use your answers to suggest
                    better matches.
                  </AppText>
                </Animated.View>
              ) : null}
            </>
          }
        />

        {/* ── Answer sheet or Continue ── */}
        {isComplete ? (
          <BottomSheet>
            <View style={{ paddingHorizontal: 16, paddingBottom: 4 }}>
              <Tap label="Continue to app" onPress={handleDone}>
                <LinearGradient
                  colors={ACTION_GRADIENT}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    height: 56,
                    borderRadius: 28,
                  }}
                >
                  <AppText
                    style={{
                      color: "#FFFFFF",
                      fontFamily: FONT.semi,
                      fontSize: 16,
                    }}
                  >
                    Continue to app
                  </AppText>
                  <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                </LinearGradient>
              </Tap>
            </View>
          </BottomSheet>
        ) : currentQuestion && !isTyping ? (
          <BottomSheet key={currentQuestion.key}>
            <SheetHeader
              title={
                mode === "text"
                  ? "In your own words"
                  : mode === "scale"
                    ? "Pick a number"
                    : "Choose one"
              }
              disabled={isBusy}
              onSkip={() => void skipQuestion()}
            />
            {failedSend ? (
              <RetryNotice
                message={
                  failedSend.kind === "skip"
                    ? "Couldn't skip. Check your connection."
                    : "Your answer didn't send. Check your connection."
                }
                disabled={isBusy}
                onRetry={handleRetry}
              />
            ) : null}
            {mode === "scale" ? (
              <ScaleInput
                accent={accent}
                disabled={isBusy}
                onSelect={handleOption}
              />
            ) : mode === "options" ? (
              <OptionList
                question={currentQuestion}
                accent={accent}
                disabled={isBusy}
                onSelect={handleOption}
              />
            ) : (
              <TextAnswer
                isBusy={isBusy}
                inputText={inputText}
                accent={accent}
                onChangeText={setInputText}
                onSend={handleSend}
              />
            )}
          </BottomSheet>
        ) : connectFailed && !isTyping && messages.length > 0 ? (
          // The greeting arrived but the first question did not.
          <BottomSheet>
            <RetryNotice
              message="Couldn't load your question. Check your connection."
              disabled={isBusy}
              onRetry={() => void connect()}
            />
          </BottomSheet>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}
