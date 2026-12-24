import { useColorScheme } from 'react-native';

import { palette } from '@/theme/colors';

export const DANGER = '#E5484D';

/** Border colours shared by Input and TextArea so every field reads the same. */
export function useFieldColors() {
  const isDark = useColorScheme() === 'dark';
  return {
    idle: isDark ? '#3D3250' : '#EEE8F7',
    focus: palette.accent,
    error: DANGER,
    background: isDark ? palette.deepPurple : palette.white,
    disabledBackground: isDark ? '#1A1523' : '#F4F1F8',
  };
}
