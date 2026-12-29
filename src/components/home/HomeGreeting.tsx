import { Image } from "expo-image";
import { View } from "react-native";

import { AppIcon, type AppIconName } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { Doodle } from "@/components/ui/Doodle";
import { PressableOpacity } from "@/components/ui/PressableOpacity";
import { useAppTheme } from "@/theme/useAppTheme";
import { profileImageSource } from "@/utils/image";

export type HomeShortcut = {
  id: string;
  label: string;
  icon: AppIconName;
  onPress: () => void;
};

type HomeGreetingProps = {
  name: string;
  photo?: string;
  gender?: string;
  shortcuts: HomeShortcut[];
  onOpenProfile: () => void;
};

function greetingFor(hour: number): string {
  if (hour < 5) return "Good evening";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/** Welcome card: who is signed in, and the lists people come back to most. */
export function HomeGreeting({
  name,
  photo,
  gender,
  shortcuts,
  onOpenProfile,
}: HomeGreetingProps) {
  const { colors, spacing, radii, ms, width, isDark } = useAppTheme();
  const avatar = ms(54);
  const firstName = name.trim().split(/\s+/)[0];
  const art = Math.min(width * 0.5, 230);
  const soft = isDark ? colors.textMuted : "#7A5046";

  return (
    <View
      style={{
        marginHorizontal: spacing.lg,
        borderRadius: radii.xl,
        overflow: "hidden",
        backgroundColor: isDark ? colors.primarySoft : "#FFE8DF",
      }}
    >
      <View style={{ minHeight: art * 0.82 + spacing.lg }}>
        <View style={{ position: "absolute", right: 0, bottom: 0 }}>
          <Doodle name="couple-bench" width={art} />
        </View>
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            padding: spacing.lg,
            paddingRight: art * 0.86,
            gap: spacing.sm,
          }}
        >
          <PressableOpacity
            onPress={onOpenProfile}
            accessibilityRole="button"
            accessibilityLabel="Open my profile"
            style={{ gap: spacing.sm }}
          >
            <Image
              source={profileImageSource(photo, gender)}
              style={{
                width: avatar,
                height: avatar,
                borderRadius: avatar / 2,
                borderWidth: 3,
                borderColor: colors.card,
                backgroundColor: colors.skeleton,
              }}
              contentFit="cover"
              transition={150}
            />
            <View>
              <AppText variant="label" style={{ color: soft }}>
                {greetingFor(new Date().getHours())},
              </AppText>
              <AppText
                variant="title"
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
              >
                {firstName || "Welcome"}
              </AppText>
            </View>
            <AppText variant="caption" style={{ color: soft }}>
              Good things take time. Go at your own pace.
            </AppText>
          </PressableOpacity>
        </View>
      </View>

      <View
        style={{
          flexDirection: "row",
          margin: spacing.sm,
          marginTop: 0,
          paddingVertical: spacing.xs,
          borderRadius: radii.lg,
          backgroundColor: colors.card,
        }}
      >
        {shortcuts.map((item) => (
          <PressableOpacity
            key={item.id}
            onPress={item.onPress}
            accessibilityRole="button"
            accessibilityLabel={item.label}
            style={{
              flex: 1,
              alignItems: "center",
              gap: spacing.xs,
              paddingVertical: spacing.sm,
            }}
          >
            <AppIcon name={item.icon} size={ms(26)} />
            <AppText
              variant="captionMedium"
              numberOfLines={1}
              maxFontSizeMultiplier={1.15}
            >
              {item.label}
            </AppText>
          </PressableOpacity>
        ))}
      </View>
    </View>
  );
}
