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
 * "Your strengths: A, B, C" become a titled group of chips; anything else,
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
              fontSize: t.fs(14.5),
              lineHeight: t.fs(14.5) * 1.6,
              color: C.bodyText,
            }}
          >
            {block.text}
          </AppText>
        ) : (
          <View key={index} style={{ gap: t.spacing.sm }}>
            <AppText
              style={{
                fontFamily: "Poppins_600SemiBold",
                fontSize: t.fs(13),
                color: C.textPrimary,
              }}
            >
              {block.title}
            </AppText>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7 }}>
              {block.items.map((item) => (
                <View
                  key={item}
                  style={{
                    paddingHorizontal: 11,
                    paddingVertical: 5,
                    borderRadius: 999,
                    backgroundColor: C.considerBg,
                    borderWidth: 1,
                    borderColor: C.considerBorder,
                  }}
                >
                  <AppText
                    style={{
                      fontFamily: "Poppins_500Medium",
                      fontSize: t.fs(12),
                      color: C.accentSoft,
                    }}
                  >
                    {item}
                  </AppText>
                </View>
              ))}
            </View>
          </View>
        ),
      )}
    </View>
  );
}
