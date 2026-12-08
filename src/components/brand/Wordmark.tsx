import LogoRmSvg from '@assets/logo/Logo_RM.svg';

type WordmarkProps = { width?: number };

const VIEW_BOX = '0 73 143 16';

/**
 * "Restart Matrimony" text from assets/logo/Logo_RM.svg.
 * The viewBox crops to the wordmark so it can animate separately from the mark.
 */
export function Wordmark({ width = 143 }: WordmarkProps) {
  return (
    <LogoRmSvg width={width} height={(width * 16) / 143} viewBox={VIEW_BOX} accessibilityLabel="Restart Matrimony" />
  );
}
