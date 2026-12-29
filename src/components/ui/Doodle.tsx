import type { FC } from "react";
import { View } from "react-native";
import type { SvgProps } from "react-native-svg";

import BadgeSvg from "@assets/doodles/badge.svg";
import ChatSvg from "@assets/doodles/chat.svg";
import CoffeeSvg from "@assets/doodles/coffee.svg";
import CoupleBenchSvg from "@assets/doodles/couple-bench.svg";
import CrownSvg from "@assets/doodles/crown.svg";
import FlowerSvg from "@assets/doodles/flower.svg";
import HeartSvg from "@assets/doodles/heart.svg";
import InviteSvg from "@assets/doodles/invite.svg";
import LetterSvg from "@assets/doodles/letter.svg";
import PortraitManSvg from "@assets/doodles/portrait-man.svg";
import PortraitWomanSvg from "@assets/doodles/portrait-woman.svg";
import RingsSvg from "@assets/doodles/rings.svg";

/** Drawings from assets/doodles, with their height for a width of 1. */
const DOODLES = {
  badge: { Art: BadgeSvg, ratio: 1 },
  chat: { Art: ChatSvg, ratio: 1 },
  coffee: { Art: CoffeeSvg, ratio: 1 },
  "couple-bench": { Art: CoupleBenchSvg, ratio: 180 / 220 },
  crown: { Art: CrownSvg, ratio: 130 / 160 },
  flower: { Art: FlowerSvg, ratio: 1 },
  heart: { Art: HeartSvg, ratio: 1 },
  invite: { Art: InviteSvg, ratio: 150 / 180 },
  letter: { Art: LetterSvg, ratio: 1 },
  "portrait-man": { Art: PortraitManSvg, ratio: 180 / 150 },
  "portrait-woman": { Art: PortraitWomanSvg, ratio: 180 / 150 },
  rings: { Art: RingsSvg, ratio: 1 },
} satisfies Record<string, { Art: FC<SvgProps>; ratio: number }>;

export type DoodleName = keyof typeof DOODLES;

/** A decorative drawing. Hidden from screen readers. */
export function Doodle({ name, width }: { name: DoodleName; width: number }) {
  const { Art, ratio } = DOODLES[name];
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width, height: width * ratio }}
    >
      <Art width={width} height={width * ratio} />
    </View>
  );
}
