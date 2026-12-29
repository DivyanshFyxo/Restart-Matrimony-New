import { useMemo } from "react";
import { View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { useAppTheme } from "@/theme/useAppTheme";
import { useMeterColors } from "./palette";

type Block =
  | { kind: "text"; text: string }
  | { kind: "list"; title: string; items: string[] };

/**
 * The API joins its insights into one string. Lines shaped like
 * "Your strengths: A, B, C" become a titled line; anything else,
 * including ordinary sentences that contain a colon, stays as text.
 */
export function parseInsight(summary: string): Block[] {
  return summary
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((text): Block => {
      const match = /^([^:.]{3,40}):\s*(.+)$/.exec(text);
      const items = (match?.[2] ?? "")
        .replace(/\.$/, "")
        .split(/,\s*/)
        .map((item) => item.trim())
        .filter(Boolean);
      const isList =
        items.length > 1 &&
        items.every((item) => item.length <= 40 && !item.includes("."));
      return match?.[1] && isList
        ? { kind: "list", title: match[1], items }
        : { kind: "text", text };
    });
}

export function MeterInsight({ summary }: { summary: string }) {
  const t = useAppTheme();
  const C = useMeterColors();
  const blocks = useMemo(() => parseInsight(summary), [summary]);

  return (
    <View style={{ gap: t.spacing.md }}>
      {blocks.map((block, index) =>
        block.kind === "text" ? (
          <AppText
            key={index}
            style={{
              fontSize: t.fs(14),
              lineHeight: t.fs(14) * 1.6,
              color: C.textSecondary,
            }}
          >
            {block.text}
          </AppText>
        ) : (
          <View key={index} style={{ gap: 2 }}>
            <AppText
              style={{
                fontFamily: "Poppins_500Medium",
                fontSize: t.fs(13),
                color: C.textPrimary,
              }}
            >
              {block.title}
            </AppText>
            <AppText
              style={{
                fontSize: t.fs(13),
                lineHeight: t.fs(13) * 1.6,
                color: C.textSecondary,
              }}
            >
              {block.items.join(", ")}
            </AppText>
          </View>
        ),
      )}
    </View>
  );
}
