/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  // 'class' (not 'media'): NativeWind 4 crashes on web with 'media'. Native still follows the OS theme.
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        poppins: ['Poppins_400Regular'],
        'poppins-medium': ['Poppins_500Medium'],
        'poppins-semibold': ['Poppins_600SemiBold'],
        'poppins-bold': ['Poppins_700Bold'],
      },
      colors: {
        // Brand
        primary: {
          DEFAULT: '#FD595C',
          pressed: '#E8474A',
          soft: '#FFF5F5',
        },
        accent: {
          DEFAULT: '#8944FF',
          pressed: '#7533E6',
          soft: '#F8F5FF',
        },
        // Light theme
        background: '#FFFFFF',
        surface: '#F8F5FF',
        border: '#ECE6F5',
        ink: {
          DEFAULT: '#1C1C1C',
          muted: '#6E6878',
        },
        // Dark theme
        night: {
          DEFAULT: '#1C1C1C',
          surface: '#231429',
          elevated: '#2E1D36',
          border: '#3B2A44',
          text: '#FFFFFF',
          muted: '#B3A9BF',
        },
        danger: '#E5484D',
        navy: '#101828',
      },
    },
  },
  plugins: [],
};
