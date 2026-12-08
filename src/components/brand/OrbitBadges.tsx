import SendBadgeSvg from '@assets/onboarding/Group 1.svg';
import HeartBadgeSvg from '@assets/onboarding/Group 2.svg';
import PurpleRingSvg from '@assets/onboarding/Ellipse 1.svg';
import CoralRingSvg from '@assets/onboarding/Ellipse 2.svg';

type SizeProps = { size: number };

/** Purple send badge: assets/onboarding/Group 1.svg. */
export function SendBadge({ size }: SizeProps) {
  return <SendBadgeSvg width={size} height={size} />;
}

/** Coral heart badge: assets/onboarding/Group 2.svg. */
export function HeartBadge({ size }: SizeProps) {
  return <HeartBadgeSvg width={size} height={size} />;
}

/**
 * The Ellipse exports are full dashed circles (r = 170.5) clipped by a small
 * Figma viewBox. Widening the viewBox to the whole circle lets us rotate it.
 * Centre is (58.5, 91.5) for Ellipse 1 and (172, 172) for Ellipse 2.
 */
export const RING_RADIUS = 170.5;
export const RING_VIEW = 345;
const HALF = RING_VIEW / 2;

export function PurpleRing({ size }: SizeProps) {
  return <PurpleRingSvg width={size} height={size} viewBox={`${58.5 - HALF} ${91.5 - HALF} ${RING_VIEW} ${RING_VIEW}`} />;
}

export function CoralRing({ size }: SizeProps) {
  return <CoralRingSvg width={size} height={size} viewBox={`${172 - HALF} ${172 - HALF} ${RING_VIEW} ${RING_VIEW}`} />;
}
