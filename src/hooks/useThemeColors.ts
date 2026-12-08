import { useColorScheme } from 'react-native';

import { darkColors, lightColors, type ThemeColors } from '@/theme/colors';

export function useThemeColors(): ThemeColors {
  return useColorScheme() === 'dark' ? darkColors : lightColors;
}
