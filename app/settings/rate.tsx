import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { PressableOpacity } from "@/components/ui/PressableOpacity";

import { SettingsScreen, SettingsSection } from "@/components/sidebar/screens";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";
import { comingSoon } from "@/utils/notify";

const STARS = [1, 2, 3, 4, 5];

const LABELS = ["Terrible", "Bad", "Okay", "Good", "Excellent"];

export default function RateScreen() {
  const { colors, spacing, radii, ms } = useAppTheme();
  const [rating, setRating] = useState(0);

  return (
    <SettingsScreen title="Rate Us" subtitle="Tell us how we did" menuId="rate">
      <SettingsSection
        title="Your rating"
        caption="Tap a star to leave a rating"
      >
        <View
          style={{
            alignItems: "center",
            gap: spacing.md,
            paddingVertical: spacing.lg,
            paddingHorizontal: spacing.lg,
          }}
        >
          {/* Stars */}
          <View style={{ flexDirection: "row", gap: spacing.sm }}>
            {STARS.map((star) => (
              <Pressable
                key={star}
                accessibilityRole="radio"
                accessibilityLabel={`${star} star${star > 1 ? "s" : ""}`}
                accessibilityState={{ selected: rating === star }}
                onPress={() => {
                  selectionHaptic();
                  setRating(star);
                }}
                style={{ padding: spacing.xxs }}
              >
                <Ionicons
                  name={rating >= star ? "star" : "star-outline"}
                  size={ms(38)}
                  color={rating >= star ? "#FFCC00" : colors.border}
                />
              </Pressable>
            ))}
          </View>

          {/* Label */}
          {rating > 0 ? (
            <AppText variant="h3" color="primary">
              {LABELS[rating - 1]}!
            </AppText>
          ) : (
            <AppText variant="caption" color="textMuted">
              Pick a star to rate your experience
            </AppText>
          )}

          {/* Submit */}
          <PressableOpacity
            accessibilityRole="button"
            accessibilityLabel="Submit rating"
            onPress={() => comingSoon("Submit rating")}
            pressedOpacity={0.8}
            style={{
              backgroundColor: rating > 0 ? colors.primary : colors.border,
              borderRadius: radii.lg,
              paddingHorizontal: spacing.xxl,
              paddingVertical: spacing.md,
            }}
          >
            <AppText variant="bodyMedium" style={{ color: "#FFF" }}>
              Submit Rating
            </AppText>
          </PressableOpacity>
        </View>
      </SettingsSection>
    </SettingsScreen>
  );
}
