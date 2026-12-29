import { Pressable, Text } from "react-native";

type AuthSwitchProps = { question: string; action: string; onPress: () => void };

/** "New here? Sign up" line that moves between login and signup. */
export function AuthSwitch({ question, action, onPress }: AuthSwitchProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={`${question} ${action}`}
      className="min-h-[44px] items-center justify-center active:opacity-60"
    >
      <Text className="font-poppins text-[14px] text-ink-muted dark:text-night-muted">
        {question}{" "}
        <Text className="font-poppins-semibold text-primary">{action}</Text>
      </Text>
    </Pressable>
  );
}
