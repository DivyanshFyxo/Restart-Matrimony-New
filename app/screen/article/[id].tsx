import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PeopleHeader } from "@/components/people/PeopleHeader";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PressableOpacity } from "@/components/ui/PressableOpacity";
import { ARTICLES, readingMinutes } from "@/content/homeTips";
import { useHomeFeed } from "@/hooks/queries/useHomeFeed";
import { useAppTheme } from "@/theme/useAppTheme";
import { toImageSource } from "@/utils/image";
import { navigateBack } from "@/utils/navigation";

const MORE_COUNT = 2;

/** A tip from Home as a full page: picture, title and the whole text. */
export default function ArticleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, spacing, radii, ms } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { data: feed } = useHomeFeed();

  const index = ARTICLES.findIndex((item) => item.id === id);
  const article = ARTICLES[index];
  // Tips that come from the API have a title and a description only.
  const tip = article ?? feed?.proTips.find((item) => item.id === id);
  // The ones that follow this one, starting again after the last.
  const more = Array.from(
    { length: MORE_COUNT },
    (_, i) => ARTICLES[(index + 1 + i) % ARTICLES.length]!,
  );

  // 16 on 26: comfortable for longer reading.
  const reading = { fontSize: ms(16), lineHeight: ms(26) };

  if (!tip) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <PeopleHeader title="Article" />
        <EmptyState
          icon="document-text-outline"
          title="This article is not available"
          message="Go back to Home to see the other tips."
          actionLabel="Go back"
          onAction={() => navigateBack(router)}
        />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <PeopleHeader title="Article" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xxl }}
      >
        <View
          style={{
            width: "100%",
            maxWidth: 680,
            alignSelf: "center",
            paddingHorizontal: spacing.lg,
          }}
        >
          <Image
            source={toImageSource(tip.image)}
            style={{
              width: "100%",
              aspectRatio: 4 / 3,
              borderRadius: radii.xl,
              backgroundColor: colors.skeleton,
            }}
            contentFit="cover"
            transition={200}
            accessibilityIgnoresInvertColors
          />

          <AppText
            variant="h1"
            accessibilityRole="header"
            style={{ marginTop: spacing.xl }}
          >
            {tip.title}
          </AppText>
          {article ? (
            <AppText
              variant="label"
              color="textMuted"
              style={{ marginTop: spacing.xs }}
            >
              {readingMinutes(article)} min read
            </AppText>
          ) : null}

          <AppText
            style={[
              reading,
              { marginTop: spacing.lg, fontFamily: "Poppins_500Medium" },
            ]}
          >
            {article?.intro ?? tip.description}
          </AppText>

          {article?.sections.map((section) => (
            <View key={section.heading} style={{ marginTop: spacing.xl }}>
              <AppText variant="h3" accessibilityRole="header">
                {section.heading}
              </AppText>
              {section.paragraphs.map((paragraph) => (
                <AppText
                  key={paragraph}
                  style={[reading, { marginTop: spacing.sm }]}
                >
                  {paragraph}
                </AppText>
              ))}
            </View>
          ))}

          {article ? (
            <View style={{ marginTop: spacing.xxl }}>
              <Button
                title={article.action.label}
                haptic={false}
                onPress={() => router.push(article.action.href)}
              />
            </View>
          ) : null}

          <AppText
            variant="h3"
            accessibilityRole="header"
            style={{ marginTop: spacing.xxl }}
          >
            Read next
          </AppText>
          {more.map((item) => (
            <PressableOpacity
              key={item.id}
              onPress={() =>
                router.push({
                  pathname: "/screen/article/[id]",
                  params: { id: item.id },
                })
              }
              accessibilityRole="button"
              accessibilityLabel={`Read ${item.title}`}
              pressedOpacity={0.7}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.md,
                marginTop: spacing.md,
              }}
            >
              <Image
                source={toImageSource(item.image)}
                style={{
                  width: ms(96),
                  height: ms(72),
                  borderRadius: radii.md,
                  backgroundColor: colors.skeleton,
                }}
                contentFit="cover"
              />
              <View style={{ flex: 1 }}>
                <AppText variant="lead" numberOfLines={2}>
                  {item.title}
                </AppText>
                <AppText variant="caption" color="textMuted">
                  {readingMinutes(item)} min read
                </AppText>
              </View>
            </PressableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
