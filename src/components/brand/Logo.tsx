import LogoSvg from '@assets/logo/logo.svg';

type LogoProps = { size?: number };

/** Brand mark: assets/logo/logo.svg (69x63). */
export function Logo({ size = 72 }: LogoProps) {
  return <LogoSvg width={size} height={(size * 63) / 69} accessibilityLabel="Restart Matrimony logo" />;
}
