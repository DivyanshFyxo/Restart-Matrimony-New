import { View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Doodle } from "@/components/ui/Doodle";
import { useAppTheme } from "@/theme/useAppTheme";

/** Stands in for the match grid while there is nobody to show. */
export function NoMatchesCard({ onDiscover }: { onDiscover: () => void }) {
  const { colors, spacing, radii, ms } = useAppTheme();
  const card = {
    overflow: "hidden",
    borderRadius: radii.md,
    borderWidth: 3,
    borderColor: colors.card,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  } as const;

  return (
    <View
      style={{
        alignItems: "center",
        gap: spacing.lg,
        padding: spacing.lg,
        borderRadius: radii.xl,
        borderWidth: 1,
        borderColor: colors.cardBorder,
        backgroundColor: colors.card,
      }}
    >
      <View style={{ flexDirection: "row", paddingTop: spacing.sm }}>
        <View style={[card, { transform: [{ rotate: "-7deg" }] }]}>
          <Doodle name="portrait-woman" width={ms(84)} />
        </View>
        <View
          style={[
            card,
            { marginLeft: -ms(10), transform: [{ rotate: "7deg" }] },
          ]}
        >
          <Doodle name="portrait-man" width={ms(84)} />
        </View>
        <View
          style={{
            position: "absolute",
            alignSelf: "center",
            left: ms(62),
            bottom: -ms(8),
          }}
        >
          <Doodle name="heart" width={ms(40)} />
        </View>
      </View>
      <View style={{ gap: spacing.xxs }}>
        <AppText variant="h3" align="center">
          No matches yet
        </AppText>
        <AppText color="textMuted" align="center">
          We are still looking for people who suit you. You can browse Discover
          meanwhile.
        </AppText>
      </View>
      <Button
        title="Open Discover"
        size="md"
        shape="pill"
        onPress={onDiscover}
      />
    </View>
  );
}
