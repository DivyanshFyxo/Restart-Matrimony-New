import { useQueryClient } from "@tanstack/react-query";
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
  ScrollView,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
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
import { AuthButton } from "@/components/auth/AuthButton";
import { GridBackdrop } from "@/components/auth/GridBackdrop";
import { Logo } from "@/components/brand/Logo";
import { AppIcon } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { Doodle } from "@/components/ui/Doodle";
import { IconButton } from "@/components/ui/IconButton";
import { queryKeys } from "@/hooks/queries/queryKeys";
import { type AiChatMessage, useAiChat } from "@/hooks/useAiChat";
import { useChatbotStore } from "@/store/chatbotStore";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";
import { notify } from "@/utils/notify";
import { PressableOpacity } from "@/components/ui/PressableOpacity";

const AVATAR = 32;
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

/** Time for a tapped answer to show as selected before it is sent. */
const PICK_FEEDBACK_MS = 220;

/** Restart AI's face: the app's own logo on a plain disc. */
function Avatar({ size = AVATAR }: { size?: number }) {
  const { colors, isDark } = useAppTheme();

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#FFFFFF",
        borderWidth: isDark ? 0 : 1,
        borderColor: colors.border,
      }}
    >
      <Logo size={size * 0.58} />
    </View>
  );
}

/** Sets expectations before the first question. */
function ChatIntro() {
  const { ms } = useAppTheme();

  return (
    <Animated.View
      entering={ENTER_PANEL}
      style={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 24 }}
    >
      <View style={{ alignItems: "center", marginBottom: 18 }}>
        <Doodle name="coffee" width={ms(116)} />
      </View>
      <AppText variant="h2" accessibilityRole="header">
        First, a little about you
      </AppText>
      <AppText color="textMuted" style={{ marginTop: 4 }}>
        Your answers help us suggest people who suit you. Nothing here is right
        or wrong, and you can skip any question.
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

function TypingBubble() {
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
        <Avatar />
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
          <BounceDot key={delay} delay={delay} color={colors.textMuted} />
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
  /** Last bubble of a run from the same sender (shows avatar + tail). */
  isLastInGroup: boolean;
  /** The question waiting for an answer right now. */
  isActiveQuestion: boolean;
};

const MessageBubble = memo(function MessageBubble({
  msg,
  isLastInGroup,
  isActiveQuestion,
}: BubbleProps) {
  const { colors, isDark } = useAppTheme();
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
        color: colors.text,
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
          {isLastInGroup ? <Avatar /> : null}
        </View>
      ) : null}

      {isAi ? (
        <View
          style={{
            ...padding,
            flexShrink: 1,
            maxWidth: "84%",
            backgroundColor: colors.card,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 22,
            borderBottomLeftRadius: isLastInGroup ? 6 : 22,
          }}
        >
          {text}
        </View>
      ) : (
        <View
          style={{
            ...padding,
            maxWidth: "80%",
            backgroundColor: isDark ? colors.primarySoft : "#FFE3E1",
            borderRadius: 22,
            borderBottomRightRadius: isLastInGroup ? 6 : 22,
          }}
        >
          {text}
        </View>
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

const SCALE = ["1", "2", "3", "4", "5"] as const;

/** Five equal steps in one pill, like a segmented control. */
function ScaleInput({
  disabled,
  onSelect,
}: {
  disabled: boolean;
  onSelect: (value: string, label: string) => void;
}) {
  const { colors } = useAppTheme();
  const { picked, pick } = usePick(onSelect);

  return (
    <View style={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: 8 }}>
      <View
        style={{
          flexDirection: "row",
          padding: 4,
          borderRadius: 30,
          borderWidth: 1.5,
          borderColor: colors.border,
          backgroundColor: colors.background,
        }}
      >
        {SCALE.map((value) => {
          const active = picked === value;
          return (
            <View key={value} style={{ flex: 1 }}>
              <Tap
                label={`${value} out of 5, 1 is strongly disagree, 5 is strongly agree`}
                disabled={disabled}
                onPress={() => pick(value, value)}
              >
                <View
                  style={{
                    height: 48,
                    borderRadius: 24,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: active ? colors.primary : "transparent",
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
              </Tap>
            </View>
          );
        })}
      </View>

      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          marginTop: 8,
          paddingHorizontal: 8,
        }}
      >
        <AppText variant="caption" color="textMuted">
          Strongly disagree
        </AppText>
        <AppText variant="caption" color="textMuted">
          Strongly agree
        </AppText>
      </View>
    </View>
  );
}

function OptionList({
  question,
  disabled,
  onSelect,
}: {
  question: AiQuestion;
  disabled: boolean;
  onSelect: (value: string, label: string) => void;
}) {
  const { colors } = useAppTheme();
  const { height } = useWindowDimensions();
  const { picked, pick } = usePick(onSelect);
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
                  paddingLeft: 20,
                  paddingRight: 16,
                  paddingVertical: 11,
                  borderRadius: 28,
                  backgroundColor: active
                    ? colors.primarySoft
                    : colors.background,
                  borderWidth: 1.5,
                  borderColor: active ? colors.primary : colors.border,
                }}
              >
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

                <View
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 12,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: active ? colors.primary : "transparent",
                    borderWidth: active ? 0 : 1.5,
                    borderColor: colors.border,
                  }}
                >
                  {active ? (
                    <AppIcon name="check" size={18} color="#FFFFFF" />
                  ) : null}
                </View>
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
          backgroundColor: colors.border,
          overflow: "hidden",
        }}
      >
        <Animated.View
          style={[
            {
              height: "100%",
              borderRadius: 3,
              backgroundColor: colors.primary,
            },
            fillStyle,
          ]}
        />
      </View>
      <AppText
        variant="caption"
        color="textMuted"
        style={{ marginTop: 6, fontVariant: ["tabular-nums"] }}
      >
        Question {Math.min(answered + 1, total)} of {total}
      </AppText>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Answer sheet                                                        */
/* ------------------------------------------------------------------ */

/** Rounded surface that holds everything needed to answer the question. */
function BottomSheet({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useAppTheme();

  return (
    <Animated.View
      entering={ENTER_PANEL}
      style={{
        paddingTop: 14,
        paddingBottom: insets.bottom + 8,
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
            style={{ fontFamily: FONT.semi, fontSize: 13.5, color: colors.textMuted }}
          >
            Skip
          </AppText>
          <AppIcon name="chevron" size={16} color={colors.textMuted} />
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
      <AppIcon
        name="offline"
        size={22}
        color={colors.danger}
        accent={colors.danger}
      />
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
            <View style={{ transform: [{ rotate: "-90deg" }] }}>
              <AppIcon
                name="arrow"
                size={24}
                color={canSend ? "#FFFFFF" : colors.textMuted}
              />
            </View>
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
  const accent = colors.primary;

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
    ? "All done"
    : isTyping
      ? "Typing…"
      : "Getting to know you";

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
          isLastInGroup={!next || next.role !== item.role}
          isActiveQuestion={isActiveQuestion}
        />
      );
    },
    [messages, activeQuestionText],
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <GridBackdrop />

      {/* ── Header ── */}
      <View
        style={{
          paddingTop: insets.top + 8,
          paddingBottom: 10,
          paddingHorizontal: 16,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Avatar size={44} />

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

          <IconButton accessibilityLabel="Close Restart AI" onPress={goBack}>
            <AppIcon name="close" size={26} />
          </IconButton>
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
        behavior="padding"
        // The keyboard covers the home indicator area, so skip that space.
        keyboardVerticalOffset={-insets.bottom}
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
                  <Doodle name="letter" width={96} />
                  <AppText variant="h3" align="center">
                    We couldn&apos;t load your questions
                  </AppText>
                  <AppText color="textMuted" align="center">
                    Check your connection and try again.
                  </AppText>
                  <View style={{ alignSelf: "stretch", marginTop: 8 }}>
                    <AuthButton
                      title="Try again"
                      onPress={() => void connect()}
                    />
                  </View>
                </>
              ) : null}
            </View>
          }
          ListFooterComponent={
            <>
              {isTyping ? <TypingBubble /> : null}

              {isComplete ? (
                <Animated.View
                  entering={ENTER_PANEL}
                  style={{
                    alignItems: "center",
                    paddingHorizontal: 32,
                    paddingVertical: 24,
                  }}
                >
                  <Doodle name="invite" width={148} />
                  <AppText
                    variant="h2"
                    align="center"
                    style={{ marginTop: 16 }}
                  >
                    Thank you for sharing
                  </AppText>
                  <AppText
                    color="textMuted"
                    align="center"
                    style={{ marginTop: 4 }}
                  >
                    We&apos;ll use your answers to suggest better matches.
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
              <AuthButton title="Continue to app" onPress={handleDone} />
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
                disabled={isBusy}
                onSelect={handleOption}
              />
            ) : mode === "options" ? (
              <OptionList
                question={currentQuestion}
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
