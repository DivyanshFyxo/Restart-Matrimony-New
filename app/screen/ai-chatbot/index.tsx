import Ionicons from "@expo/vector-icons/Ionicons";
import { useQueryClient } from "@tanstack/react-query";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { memo, type ReactNode, useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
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

function AiAvatar({ size = AVATAR, color }: { size?: number; color: string }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Ionicons name="sparkles" size={size * 0.47} color="#fff" />
    </View>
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
        paddingHorizontal: 14,
        marginBottom: 10,
      }}
    >
      <View style={{ marginRight: 8 }}>
        <AiAvatar color={accent} />
      </View>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 5,
          paddingHorizontal: 16,
          paddingVertical: 15,
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: 20,
          borderBottomLeftRadius: 4,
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
};

const MessageBubble = memo(function MessageBubble({
  msg,
  accent,
  isLastInGroup,
}: BubbleProps) {
  const { colors, isDark } = useAppTheme();
  const isAi = msg.role === "ai";

  if (msg.role === "system") {
    return (
      <View
        style={{
          alignItems: "center",
          marginVertical: 6,
          paddingHorizontal: 24,
        }}
      >
        <View
          style={{
            backgroundColor: isDark
              ? "rgba(255,255,255,0.07)"
              : "rgba(0,0,0,0.05)",
            borderRadius: 20,
            paddingHorizontal: 14,
            paddingVertical: 5,
          }}
        >
          <AppText
            style={{
              fontSize: 12,
              color: colors.textMuted,
              textAlign: "center",
            }}
          >
            {msg.text}
          </AppText>
        </View>
      </View>
    );
  }

  return (
    <Animated.View
      entering={isAi ? ENTER_AI_MESSAGE : ENTER_USER_MESSAGE}
      accessibilityLiveRegion={isAi ? "polite" : "none"}
      style={{
        flexDirection: "row",
        alignItems: "flex-end",
        justifyContent: isAi ? "flex-start" : "flex-end",
        paddingHorizontal: 14,
        marginBottom: isLastInGroup ? 12 : 3,
      }}
    >
      {isAi ? (
        <View style={{ width: AVATAR, marginRight: 8 }}>
          {isLastInGroup ? <AiAvatar color={accent} /> : null}
        </View>
      ) : null}

      <View
        style={{
          maxWidth: "80%",
          backgroundColor: isAi ? colors.card : accent,
          borderWidth: isAi ? 1 : 0,
          borderColor: colors.border,
          borderRadius: 20,
          borderBottomLeftRadius: isAi && isLastInGroup ? 4 : 20,
          borderBottomRightRadius: !isAi && isLastInGroup ? 4 : 20,
          paddingHorizontal: 14,
          paddingVertical: 10,
        }}
      >
        <AppText
          selectable
          style={{
            fontSize: 15,
            lineHeight: 22,
            color: isAi ? colors.text : "#fff",
          }}
        >
          {msg.text}
        </AppText>
      </View>
    </Animated.View>
  );
});

/* ------------------------------------------------------------------ */
/* Answer inputs                                                       */
/* ------------------------------------------------------------------ */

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
  const [picked, setPicked] = useState<string | null>(null);

  return (
    <Animated.View
      entering={ENTER_PANEL}
      style={{ paddingHorizontal: 16, paddingBottom: 12, paddingTop: 4 }}
    >
      <View style={{ flexDirection: "row", gap: 8 }}>
        {["1", "2", "3", "4", "5"].map((rating) => {
          const active = picked === rating;
          return (
            <View key={rating} style={{ flex: 1 }}>
              <Tap
                label={`Rate ${rating} out of 5`}
                disabled={disabled}
                onPress={() => {
                  selectionHaptic();
                  setPicked(rating);
                  onSelect(rating, rating);
                }}
              >
                <View
                  style={{
                    height: 52,
                    borderRadius: 16,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: active ? accent : accent + "14",
                    borderWidth: 1.5,
                    borderColor: active ? accent : accent + "55",
                  }}
                >
                  <AppText
                    style={{
                      fontSize: 18,
                      fontWeight: "700",
                      color: active ? "#fff" : accent,
                    }}
                  >
                    {rating}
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
          paddingHorizontal: 2,
        }}
      >
        <AppText style={{ fontSize: 11.5, color: colors.textMuted }}>
          Strongly disagree
        </AppText>
        <AppText style={{ fontSize: 11.5, color: colors.textMuted }}>
          Strongly agree
        </AppText>
      </View>
    </Animated.View>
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
  const [picked, setPicked] = useState<string | null>(null);
  const options = question.options ?? [];

  return (
    <Animated.View entering={ENTER_PANEL}>
      {/* Long lists scroll instead of squeezing the conversation away */}
      <ScrollView
        style={{ maxHeight: height * 0.4 }}
        contentContainerStyle={{
          paddingHorizontal: 14,
          paddingBottom: 12,
          paddingTop: 4,
          gap: 8,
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
            <Tap
              key={opt.value}
              label={opt.label}
              disabled={disabled}
              onPress={() => {
                selectionHaptic();
                setPicked(opt.value);
                onSelect(opt.value, opt.label);
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                  paddingLeft: 10,
                  paddingRight: 14,
                  paddingVertical: 12,
                  borderRadius: 16,
                  backgroundColor: active ? accent + "14" : colors.card,
                  borderWidth: 1.5,
                  borderColor: active ? accent : colors.border,
                }}
              >
                <View
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 15,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: active ? accent : accent + "18",
                  }}
                >
                  <AppText
                    style={{
                      fontSize: 12.5,
                      fontWeight: "800",
                      color: active ? "#fff" : accent,
                    }}
                  >
                    {badge}
                  </AppText>
                </View>

                <View style={{ flex: 1 }}>
                  <AppText
                    style={{
                      fontSize: 14.5,
                      lineHeight: 20,
                      fontWeight: "500",
                      color: colors.text,
                    }}
                  >
                    {opt.label}
                  </AppText>
                </View>

                <Ionicons
                  name={active ? "checkmark-circle" : "chevron-forward"}
                  size={active ? 20 : 16}
                  color={active ? accent : colors.textMuted}
                />
              </View>
            </Tap>
          );
        })}
      </ScrollView>
    </Animated.View>
  );
}

/* ------------------------------------------------------------------ */
/* Progress                                                            */
/* ------------------------------------------------------------------ */

function ProgressStrip({
  answered,
  total,
  percentage,
  fg,
  muted,
  track,
  fillColor,
}: {
  answered: number;
  total: number;
  percentage: number;
  fg: string;
  muted: string;
  track: string;
  fillColor: string;
}) {
  const pct = Math.min(100, Math.max(0, percentage));
  const fill = useSharedValue(pct);

  useEffect(() => {
    fill.set(withTiming(pct, { duration: 450 }));
  }, [pct, fill]);

  const fillStyle = useAnimatedStyle(() => ({ width: `${fill.get()}%` }));

  return (
    <View style={{ marginTop: 14 }}>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          marginBottom: 6,
        }}
      >
        <AppText style={{ fontSize: 12, color: muted }}>
          Question {Math.min(answered + 1, total)} of {total}
        </AppText>
        <AppText style={{ fontSize: 12, fontWeight: "700", color: fg }}>
          {Math.round(pct)}%
        </AppText>
      </View>
      <View
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}
        style={{
          height: 5,
          borderRadius: 3,
          backgroundColor: track,
          overflow: "hidden",
        }}
      >
        <Animated.View
          style={[
            { height: "100%", borderRadius: 3, backgroundColor: fillColor },
            fillStyle,
          ]}
        />
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Composer                                                            */
/* ------------------------------------------------------------------ */

function Composer({
  mode,
  hasQuestion,
  isTyping,
  isBusy,
  inputText,
  accent,
  onSkip,
  onChangeText,
  onSend,
}: {
  mode: InputMode;
  hasQuestion: boolean;
  isTyping: boolean;
  isBusy: boolean;
  inputText: string;
  accent: string;
  onSkip: () => void;
  onChangeText: (text: string) => void;
  onSend: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const canSend = inputText.trim().length > 0 && !isBusy;

  return (
    <View
      style={{
        paddingTop: 8,
        paddingBottom: insets.bottom + 8,
        paddingHorizontal: 14,
        backgroundColor: colors.card,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        gap: 8,
      }}
    >
      {hasQuestion && !isTyping ? (
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <AppText style={{ fontSize: 12, color: colors.textMuted }}>
            {mode === "text" ? "Type your answer below" : "Tap an answer above"}
          </AppText>
          <Tap
            label="Skip this question"
            onPress={onSkip}
            disabled={isBusy}
            hitSlop={8}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
                paddingVertical: 4,
              }}
            >
              <AppText
                style={{ fontSize: 13, fontWeight: "600", color: accent }}
              >
                Skip
              </AppText>
              <Ionicons
                name="play-skip-forward-outline"
                size={14}
                color={accent}
              />
            </View>
          </Tap>
        </View>
      ) : null}

      {mode === "text" ? (
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8 }}>
          <View
            style={{
              flex: 1,
              minHeight: 46,
              justifyContent: "center",
              borderRadius: 23,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.background,
              paddingHorizontal: 16,
            }}
          >
            <TextInput
              style={{
                maxHeight: 110,
                paddingVertical: 10,
                fontSize: 15,
                color: colors.text,
                fontFamily: "Poppins_400Regular",
              }}
              placeholder="Type your answer…"
              placeholderTextColor={colors.textMuted}
              value={inputText}
              onChangeText={onChangeText}
              maxLength={MAX_ANSWER_LENGTH}
              multiline
              returnKeyType="send"
              submitBehavior="blurAndSubmit"
              onSubmitEditing={onSend}
              editable={!isBusy}
              accessibilityLabel="Your answer"
            />
          </View>

          <Tap label="Send answer" onPress={onSend} disabled={!canSend}>
            <View
              style={{
                width: 46,
                height: 46,
                borderRadius: 23,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: canSend ? accent : colors.border,
              }}
            >
              {isBusy ? (
                <ActivityIndicator
                  size="small"
                  color={canSend ? "#fff" : colors.textMuted}
                />
              ) : (
                <Ionicons
                  name="arrow-up"
                  size={20}
                  color={canSend ? "#fff" : colors.textMuted}
                />
              )}
            </View>
          </Tap>
        </View>
      ) : null}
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

  // Header: deep brand purple in dark mode, soft lavender with dark ink in
  // light mode so the screen no longer looks like a dark-only surface.
  const headerGradient: [string, string] = isDark
    ? [accent, accent + "D9"]
    : ["#F2EAFF", "#DFD1FF"];
  const headerFg = isDark ? "#FFFFFF" : "#2E1065";
  const headerMuted = isDark
    ? "rgba(255,255,255,0.82)"
    : "rgba(46,16,101,0.70)";
  const headerControlBg = isDark
    ? "rgba(255,255,255,0.22)"
    : "rgba(124,58,237,0.12)";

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
    startSession,
    submitAnswer,
    skipQuestion,
  } = useAiChat();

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
    void submitAnswer(text);
  };

  const handleOption = (value: string, label: string) => {
    void submitAnswer(value, label);
  };

  const mode = getInputMode(currentQuestion, isComplete);
  const showAnswerPicker =
    !isTyping && (mode === "options" || mode === "scale");

  const statusText = isComplete
    ? "Profile complete"
    : isTyping
      ? "Typing…"
      : "Your personal matchmaker";

  const renderMessage = useCallback(
    ({ item, index }: { item: AiChatMessage; index: number }) => {
      const next = messages[index + 1];
      return (
        <MessageBubble
          msg={item}
          accent={accent}
          isLastInGroup={!next || next.role !== item.role}
        />
      );
    },
    [messages, accent],
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style={isDark ? "light" : "dark"} />
      {/* ── Header ── */}
      <LinearGradient
        colors={headerGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          paddingTop: insets.top + 10,
          paddingBottom: 14,
          paddingHorizontal: 16,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <View>
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: headerControlBg,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name="sparkles" size={22} color={headerFg} />
            </View>
            <View
              style={{
                position: "absolute",
                right: 0,
                bottom: 0,
                width: 12,
                height: 12,
                borderRadius: 6,
                backgroundColor: "#4ADE80",
                borderWidth: 2,
                borderColor: headerGradient[0],
              }}
            />
          </View>

          <View style={{ flex: 1 }}>
            <AppText
              accessibilityRole="header"
              style={{ fontSize: 17, fontWeight: "700", color: headerFg }}
            >
              Restart AI
            </AppText>
            <AppText style={{ fontSize: 12, color: headerMuted }}>
              {statusText}
            </AppText>
          </View>

          {isComplete ? (
            <Animated.View entering={FadeIn.duration(300)}>
              <Ionicons name="checkmark-circle" size={26} color={headerFg} />
            </Animated.View>
          ) : null}

          <Tap label="Close Restart AI" onPress={goBack} hitSlop={8}>
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: headerControlBg,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name="close" size={22} color={headerFg} />
            </View>
          </Tap>
        </View>

        {progress && !isComplete ? (
          <ProgressStrip
            answered={progress.answered}
            total={progress.total}
            percentage={progress.percentage}
            fg={headerFg}
            muted={headerMuted}
            track={headerControlBg}
            fillColor={headerFg}
          />
        ) : null}
      </LinearGradient>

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
                      <AppText style={{ color: "#fff", fontWeight: "700" }}>
                        Try again
                      </AppText>
                    </View>
                  </Tap>
                </>
              ) : (
                <>
                  {/* <ActivityIndicator color={accent} /> */}
                  {/* <AppText style={{ color: colors.textMuted }}>
                    Connecting to Restart AI…
                  </AppText> */}
                </>
              )}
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
                    gap: 6,
                    marginHorizontal: 24,
                    marginTop: 8,
                    padding: 20,
                    borderRadius: 20,
                    backgroundColor: accent + "12",
                    borderWidth: 1,
                    borderColor: accent + "30",
                  }}
                >
                  <Ionicons name="checkmark-circle" size={36} color={accent} />
                  <AppText
                    style={{
                      fontSize: 16,
                      fontWeight: "700",
                      color: colors.text,
                    }}
                  >
                    Your profile is ready
                  </AppText>
                  <AppText
                    style={{
                      fontSize: 13.5,
                      lineHeight: 20,
                      textAlign: "center",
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

        {/* ── Answer picker ── */}
        {showAnswerPicker && currentQuestion ? (
          mode === "scale" ? (
            <ScaleInput
              key={progress?.answered ?? 0}
              accent={accent}
              disabled={isBusy}
              onSelect={handleOption}
            />
          ) : (
            <OptionList
              key={progress?.answered ?? 0}
              question={currentQuestion}
              accent={accent}
              disabled={isBusy}
              onSelect={handleOption}
            />
          )
        ) : null}

        {/* ── Composer or Continue ── */}
        {isComplete ? (
          <Animated.View
            entering={ENTER_PANEL}
            style={{
              paddingTop: 12,
              paddingBottom: insets.bottom + 12,
              paddingHorizontal: 16,
              backgroundColor: colors.card,
              borderTopWidth: 1,
              borderTopColor: colors.border,
            }}
          >
            <Tap label="Continue to app" onPress={handleDone}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  height: 54,
                  borderRadius: 27,
                  backgroundColor: accent,
                }}
              >
                <AppText
                  style={{ color: "#fff", fontWeight: "700", fontSize: 16 }}
                >
                  Continue to app
                </AppText>
                <Ionicons name="arrow-forward" size={18} color="#fff" />
              </View>
            </Tap>
          </Animated.View>
        ) : (
          <Composer
            mode={mode}
            hasQuestion={currentQuestion !== null}
            isTyping={isTyping}
            isBusy={isBusy}
            inputText={inputText}
            accent={accent}
            onSkip={() => void skipQuestion()}
            onChangeText={setInputText}
            onSend={handleSend}
          />
        )}
      </KeyboardAvoidingView>
    </View>
  );
}
