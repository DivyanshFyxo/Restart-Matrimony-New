import { SvgXml } from 'react-native-svg';
import { useAppTheme } from '@/theme/useAppTheme';

/** ── Like heart (filled brand color) ───────────────────────────────────── */

export function LikeIcon({ size = 28, color }: { size?: number; color?: string }) {
  const { colors } = useAppTheme();
  return (
    <SvgXml
      xml={`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M12 21.35l-1.45-1.32C8.41 18.59 6 16.34 6 14c0-2.21 1.79-4 4-4 .55 0 1 .45 1 1 0 1.19.83 2.49 2 3.09 1.17-.6 2-1.9 2-3.09 0-.55.45-1 1-1 2.21 0 4 1.79 4 4 0 2.34-2.41 4.59-4.55 6.35z" fill="${color ?? colors.primary}" />
</svg>`}
      width={size}
      height={size}
    />
  );
}

/** ── Pass / dislike X mark ─────────────────────────────────────────────── */

export function PassIcon({ size = 28, color }: { size?: number; color?: string }) {
  const { colors } = useAppTheme();
  return (
    <SvgXml
      xml={`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M12 9.5l6.36 6.36-1.41 1.41L12 10.92l-4.95 4.95-1.41-1.41L10.59 9.5 5.64 4.54 7.05 3.11 12 8.54l4.95-4.95 1.41 1.41L13.41 9.5z" fill="${color ?? colors.textMuted}" />
</svg>`}
      width={size}
      height={size}
    />
  );
}

/** ── Rewind / undo arrow ───────────────────────────────────────────────── */

export function RewindIcon({ size = 24, color }: { size?: number; color?: string }) {
  const { colors } = useAppTheme();
  return (
    <SvgXml
      xml={`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M12.5 18c-.55 0-1-.45-1-1v-4.9c0-.3-.13-.56-.31-.75l-4.1-4.2c-.33-.34-.82-.33-1.15.01l-4.1 4.2c-.37.38-.38 1.01-.01 1.41l4.2 4.2c.37.37 1.04.37 1.41.01l4.1-4.2c.18-.19.29-.45.29-.75v4.9c0 .55-.45 1-1 1zM18.5 16c-.55 0-1-.45-1-1v-4.9c0-.3-.13-.56-.31-.75l-4.1-4.2c-.33-.34-.82-.33-1.15.01l-4.1 4.2c-.37.38-.38 1.01-.01 1.41l4.2 4.2c.37.37 1.04.37 1.41.01l4.1-4.2c.18-.19.29-.45.29-.75v4.9c0 .55-.45 1-1 1z" fill="${color ?? colors.textMuted}" />
</svg>`}
      width={size}
      height={size}
    />
  );
}

/** ── Verified check badge ──────────────────────────────────────────────── */

export function VerifiedIcon({ size = 16, color }: { size?: number; color?: string }) {
  const { colors } = useAppTheme();
  return (
    <SvgXml
      xml={`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M9 16.17l-1.29-1.29c-.39-.39-1.02-.39-1.41 0-.39.39-.39 1.02 0 1.41l3 3c.19.19.45.29.71.29s.52-.1.71-.29l7-7c.39-.39.39-1.02 0-1.41-.39-.39-1.02-.39-1.41 0l-5.5 5.5-2-2c-.39-.39-1.02-.39-1.41 0z" fill="${color ?? colors.success}" />
</svg>`}
      width={size}
      height={size}
    />
  );
}
