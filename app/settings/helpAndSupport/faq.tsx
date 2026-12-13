import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import Animated, {
  FadeIn,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import {
  SettingsRow,
  SettingsScreen,
  SettingsSection,
} from "@/components/sidebar/screens";
import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";

type Faq = { q: string; a: string };

const FAQS: Faq[] = [
  {
    q: "Who can join Restart Matrimony?",
    a: "Anyone looking to marry again: divorced, widowed or separated men and women, and single parents. It's also open to people marrying for the first time who want a partner comfortable with a previous chapter.",
  },
  {
    q: "Can I create a profile for my son or daughter?",
    a: "Yes. When you start, Matchmaker AI asks who the profile is for. Parents, siblings and cousins can set it up, and the person's identity is confirmed through KYC.",
  },
  {
    q: "Do I have to share why my last marriage ended?",
    a: "No. Relationship background, children, health and community questions all include \u201CPrefer not to say\u201D. You decide how much appears on your profile.",
  },
  {
    q: "How long does verification take?",
    a: "Once you submit your face scan and ID, the review usually finishes within 24 hours. If something doesn't match, you can re-verify from the app.",
  },
  {
    q: "Can I talk to a match without sharing my number?",
    a: "Yes. Messages, voice notes, voice calls and video calls all happen inside the app.",
  },
  {
    q: "What does Premium cost?",
    a: "Restart Matrimony Premium is \u20B9150.99 per month. Restart Matrimony Free costs nothing and includes Matchmaker AI, verification, daily matches and chat requests.",
  },
  {
    q: "How do I cancel Premium?",
    a: "Premium renews automatically. You can cancel any time in account settings. Refunds are covered by our Refund Policy.",
  },
  {
    q: "Which payment methods can I use?",
    a: "UPI, Google Pay, Apple Pay, Visa, Mastercard and American Express.",
  },
];

type ItemProps = {
  item: Faq;
  open: boolean;
  first: boolean;
  onToggle: () => void;
};

function FaqItem({ item, open, first, onToggle }: ItemProps) {
  const { colors, spacing, radii, ms } = useAppTheme();

  const rotation = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    rotation.set(withTiming(open ? 1 : 0, { duration: 200 }));
  }, [open, rotation]);

  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.get() * 180}deg` }],
  }));

  return (
    <Animated.View
      layout={LinearTransition.duration(200)}
      style={{
        borderTopWidth: first ? 0 : 1,
        borderTopColor: colors.cardBorder,
        backgroundColor: open ? colors.primarySoft : "transparent",
      }}
    >
      {/* Layout lives in the inner View so it is never lost when Pressable styles are wrapped. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={item.q}
        accessibilityState={{ expanded: open }}
        onPress={() => {
          selectionHaptic();
          onToggle();
        }}
        style={({ pressed }) => ({ opacity: pressed ? 0.65 : 1 })}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.md,
            minHeight: ms(56),
            paddingVertical: spacing.md,
            paddingHorizontal: spacing.lg,
          }}
        >
          <View style={{ flex: 1 }}>
            <AppText variant="bodyMedium" color={open ? "primary" : "text"}>
              {item.q}
            </AppText>
          </View>

          <View
            style={{
              width: ms(28),
              height: ms(28),
              borderRadius: radii.pill,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: open ? colors.card : colors.surface,
            }}
          >
            <Animated.View style={chevronStyle}>
              <Ionicons
                name="chevron-down-outline"
                size={ms(16)}
                color={open ? colors.primary : colors.textMuted}
              />
            </Animated.View>
          </View>
        </View>
      </Pressable>

      {open ? (
        <Animated.View
          entering={FadeIn.duration(220)}
          style={{
            paddingHorizontal: spacing.lg,
            paddingBottom: spacing.lg,
            paddingRight: spacing.lg + ms(28) + spacing.md,
          }}
        >
          <AppText variant="body" color="textMuted">
            {item.a}
          </AppText>
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

export default function FaqScreen() {
  const { colors, radii } = useAppTheme();
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <SettingsScreen
      title="FAQ"
      subtitle="Questions people ask before they restart"
      menuId="help"
    >
      <View
        style={{
          backgroundColor: colors.card,
          borderRadius: radii.xl,
          borderWidth: 1,
          borderColor: colors.cardBorder,
          overflow: "hidden",
        }}
      >
        {FAQS.map((item, index) => (
          <FaqItem
            key={item.q}
            item={item}
            first={index === 0}
            open={openIndex === index}
            onToggle={() => setOpenIndex(openIndex === index ? null : index)}
          />
        ))}
      </View>

      <SettingsSection title="Still need help?">
        <SettingsRow
          icon="mail-outline"
          iconBg="#5856D6"
          label="Contact Support"
          description="Write to us and we will get back to you"
          onPress={() => router.push("/settings/helpAndSupport/contactSupport")}
        />
      </SettingsSection>
    </SettingsScreen>
  );
}
