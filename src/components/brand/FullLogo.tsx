import LogoLockupSvg from '@assets/logo/Logo_RM.svg';

type FullLogoProps = { width?: number };

/** Complete brand lockup (mark + wordmark): assets/logo/Logo_RM.svg (143x89). */
export function FullLogo({ width = 180 }: FullLogoProps) {
  return (
    <LogoLockupSvg
      width={width}
      height={(width * 89) / 143}
      accessibilityLabel="Restart Matrimony logo"
    />
  );
}
