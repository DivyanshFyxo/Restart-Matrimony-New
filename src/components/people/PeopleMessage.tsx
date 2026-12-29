import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Doodle, type DoodleName } from "@/components/ui/Doodle";
import { useAppTheme } from "@/theme/useAppTheme";

type PeopleMessageProps = {
  art: DoodleName;
  title: string;
  message: string;
  actionLabel: string;
  onAction: () => void;
};

/** Fills the page when there is nobody to list, or the list did not load. */
export function PeopleMessage({
  art,
  title,
  message,
  actionLabel,
  onAction,
}: PeopleMessageProps) {
  const { spacing, ms } = useAppTheme();
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={{ flex: 1 }}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        flexGrow: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: spacing.xl,
        paddingTop: spacing.lg,
        // Lifted a little: the optical middle is above the real one.
        paddingBottom: insets.bottom + ms(72),
      }}
    >
      <Doodle name={art} width={ms(148)} />
      <AppText variant="h2" align="center" style={{ marginTop: spacing.xl }}>
        {title}
      </AppText>
      <AppText
        color="textMuted"
        align="center"
        style={{ marginTop: spacing.xs, maxWidth: ms(290) }}
      >
        {message}
      </AppText>
      <View style={{ marginTop: spacing.xl }}>
        <Button
          title={actionLabel}
          size="md"
          shape="pill"
          fullWidth={false}
          onPress={onAction}
        />
      </View>
    </ScrollView>
  );
}
