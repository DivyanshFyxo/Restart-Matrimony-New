import Ionicons from "@expo/vector-icons/Ionicons";
import type { ReactNode } from "react";
import {
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";

import { AppText } from "@/components/ui/AppText";
import type { IconName } from "@/components/ui/IconButton";
import { useAppTheme } from "@/theme/useAppTheme";

export type DocBlock =
  | { type: "p"; text: string }
  | { type: "bullets"; items: string[] };

export type DocSection = { title?: string; blocks: DocBlock[] };

const BOLD_PATTERN = /(\*\*[^*]+\*\*)/g;

/** Renders **bold** segments inside legal copy without a markdown dependency. */
export function RichText({
  text,
  style,
}: {
  text: string;
  style?: StyleProp<TextStyle>;
}) {
  const parts = text.split(BOLD_PATTERN).filter(Boolean);

  return (
    <AppText variant="body" style={style}>
      {parts.map((part, index) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <AppText key={index} variant="bodyMedium">
            {part.slice(2, -2)}
          </AppText>
        ) : (
          part
        ),
      )}
    </AppText>
  );
}

/** Bullet list with a small brand-coloured dot instead of a text glyph. */
export function DocBullets({ items }: { items: string[] }) {
  const { colors, spacing, ms } = useAppTheme();

  return (
    <View style={{ gap: spacing.xs }}>
      {items.map((item) => (
        <View
          key={item}
          style={{ flexDirection: "row", alignItems: "flex-start", gap: spacing.sm }}
        >
          <View
            style={{
              width: ms(5),
              height: ms(5),
              borderRadius: ms(3),
              marginTop: ms(9),
              backgroundColor: colors.primary,
            }}
          />
          <RichText text={item} style={{ flex: 1 }} />
        </View>
      ))}
    </View>
  );
}

/** Intro card shown above the policy sections. */
export function DocIntro({
  intro,
  icon,
  updated,
}: {
  intro: string;
  icon?: IconName;
  updated?: string;
}) {
  const { colors, spacing, radii, ms } = useAppTheme();

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "flex-start",
        gap: spacing.sm,
        padding: spacing.lg,
        borderRadius: radii.xl,
        borderWidth: 1,
        borderColor: colors.cardBorder,
        backgroundColor: colors.accentSoft,
      }}
    >
      {icon ? (
        <View
          style={{
            width: ms(34),
            height: ms(34),
            borderRadius: radii.md,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: colors.card,
          }}
        >
          <Ionicons name={icon} size={ms(18)} color={colors.accent} />
        </View>
      ) : null}

      <View style={{ flex: 1, gap: spacing.sm }}>
        <AppText variant="body">{intro}</AppText>

        {updated ? (
          <View
            style={{
              alignSelf: "flex-start",
              paddingHorizontal: spacing.sm,
              paddingVertical: 2,
              borderRadius: radii.pill,
              backgroundColor: colors.card,
            }}
          >
            <AppText variant="caption" color="textMuted">
              Last updated {updated}
            </AppText>
          </View>
        ) : null}
      </View>
    </View>
  );
}

function SectionCard({ section }: { section: DocSection }) {
  const { colors, spacing, radii, ms } = useAppTheme();

  const numbered = section.title?.match(/^(\d+)\.\s+(.*)$/);
  const number = numbered?.[1];
  const title = numbered?.[2] ?? section.title;

  return (
    <View
      style={{
        padding: spacing.lg,
        borderRadius: radii.xl,
        borderWidth: 1,
        borderColor: colors.cardBorder,
        backgroundColor: colors.card,
        gap: spacing.sm,
      }}
    >
      {title ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.sm,
            marginBottom: spacing.xxs,
          }}
        >
          {number ? (
            <View
              style={{
                width: ms(26),
                height: ms(26),
                borderRadius: ms(13),
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: colors.primarySoft,
              }}
            >
              <AppText variant="captionMedium" color="primary">
                {number}
              </AppText>
            </View>
          ) : null}

          <AppText variant="bodyMedium" style={{ flex: 1 }}>
            {title}
          </AppText>
        </View>
      ) : null}

      {section.blocks.map((block, index) =>
        block.type === "p" ? (
          <RichText key={index} text={block.text} />
        ) : (
          <DocBullets key={index} items={block.items} />
        ),
      )}
    </View>
  );
}

/** Numbered cards for Privacy Policy, Terms of Service and About pages. */
export function DocSections({ sections }: { sections: DocSection[] }) {
  return (
    <>
      {sections.map((section, index) => (
        <SectionCard key={`${section.title ?? "section"}-${index}`} section={section} />
      ))}
    </>
  );
}

/** Small centred footer used under legal and about content. */
export function DocFooter({ children }: { children: ReactNode }) {
  const { spacing } = useAppTheme();

  return (
    <View style={{ alignItems: "center", gap: 2, paddingTop: spacing.xs }}>
      {children}
    </View>
  );
}

/** Neutral info card for support notes and address blocks. */
export function InfoCard({
  title,
  icon,
  children,
  style,
}: {
  title: string;
  icon?: IconName;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, spacing, radii, ms } = useAppTheme();

  return (
    <View
      style={[
        {
          padding: spacing.lg,
          borderRadius: radii.xl,
          borderWidth: 1,
          borderColor: colors.cardBorder,
          backgroundColor: colors.surface,
          gap: spacing.sm,
        },
        style,
      ]}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
        {icon ? (
          <Ionicons name={icon} size={ms(18)} color={colors.textMuted} />
        ) : null}
        <AppText variant="bodyMedium" style={{ flex: 1 }}>
          {title}
        </AppText>
      </View>
      {children}
    </View>
  );
}
