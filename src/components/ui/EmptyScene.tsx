import type { FC, ReactNode } from "react";
import { View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import BellScene from "@assets/doodles/empty/bell.svg";
import CardsScene from "@assets/doodles/empty/cards.svg";
import MailboxScene from "@assets/doodles/empty/mailbox.svg";
import MessagesScene from "@assets/doodles/empty/messages.svg";
import OfflineScene from "@assets/doodles/empty/offline.svg";
import PhoneScene from "@assets/doodles/empty/phone.svg";
import SearchScene from "@assets/doodles/empty/search.svg";
import TableScene from "@assets/doodles/empty/table.svg";
import { MaintenanceArt } from "@/components/maintenance/MaintenanceArt";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { useAppTheme } from "@/theme/useAppTheme";

/** Drawings from assets/doodles/empty, all 240 x 180. */
const SCENES = {
  bell: BellScene,
  cards: CardsScene,
  mailbox: MailboxScene,
  maintenance: MaintenanceArt,
  messages: MessagesScene,
  offline: OfflineScene,
  phone: PhoneScene,
  search: SearchScene,
  table: TableScene,
} satisfies Record<string, FC<{ width: number; height: number }>>;

type Action = { label: string; onPress: () => void; loading?: boolean };
/** With an icon it gets an outline, so it reads as a button of its own. */
type SecondaryAction = Action & { icon?: ReactNode };

type EmptySceneProps = {
  art: keyof typeof SCENES;
  title: string;
  message: string;
  action?: Action;
  secondaryAction?: SecondaryAction;
  /** Space covered by the floating tab bar, so the scene sits in the visible part. */
  bottomInset?: number;
};

/** Fills a tab that has nothing to list: a drawing, a line or two, and a way on. */
export function EmptyScene({
  art,
  title,
  message,
  action,
  secondaryAction,
  bottomInset = 0,
}: EmptySceneProps) {
  const { spacing, ms } = useAppTheme();
  const Scene = SCENES[art];

  return (
    <View
      style={{
        flex: 1,
        width: "100%",
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: spacing.xl,
        paddingTop: spacing.lg,
        paddingBottom: bottomInset,
      }}
    >
      {/* The key replays the entrance when a tab switches to another scene. */}
      <Animated.View
        key={art}
        entering={FadeInDown.duration(320)}
        style={{ width: "100%", alignItems: "center" }}
      >
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Scene width={ms(232)} height={ms(174)} />
        </View>
        <AppText
          variant="h2"
          align="center"
          accessibilityRole="header"
          style={{ marginTop: spacing.lg }}
        >
          {title}
        </AppText>
        <AppText
          color="textMuted"
          align="center"
          style={{ marginTop: spacing.xs, maxWidth: ms(290) }}
        >
          {message}
        </AppText>
        {action ? (
          <View style={{ marginTop: spacing.xl }}>
            <Button
              title={action.label}
              size="md"
              shape="pill"
              fullWidth={false}
              loading={action.loading}
              onPress={action.onPress}
            />
          </View>
        ) : null}
        {secondaryAction ? (
          <View
            style={{ marginTop: secondaryAction.icon ? spacing.md : spacing.xs }}
          >
            <Button
              title={secondaryAction.label}
              variant={secondaryAction.icon ? "surface" : "ghost"}
              leftIcon={secondaryAction.icon}
              size="md"
              shape="pill"
              fullWidth={false}
              onPress={secondaryAction.onPress}
            />
          </View>
        ) : null}
      </Animated.View>
    </View>
  );
}
