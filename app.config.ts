import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Build-time app configuration.
 *
 * Values needed by JavaScript at runtime belong in `EXPO_PUBLIC_*` variables
 * and are read in `src/config/env.ts`, not duplicated in `extra`.
 * @see https://docs.expo.dev/workflow/configuration/
 */

const APP_ENVIRONMENTS = ['development', 'preview', 'production'] as const;
type AppEnvironment = (typeof APP_ENVIRONMENTS)[number];

const ENV_LABELS: Record<AppEnvironment, string | null> = {
  development: 'Dev',
  preview: 'Preview',
  production: null,
};

const APP_ENV = process.env.APP_ENV ?? 'development';
const appEnv: AppEnvironment = APP_ENVIRONMENTS.includes(
  APP_ENV as AppEnvironment,
)
  ? (APP_ENV as AppEnvironment)
  : 'development';

const APP = {
  name: 'Restart Matrimony',
  slug: 'restart-matrimony',
  owner: 'divyansh.kr',
  version: '1.0',
  iosBuildNumber: '2',
  scheme: 'restart-matrimony',
  iosBundleId: 'com.fyxo.restartmatrimonyapp',
  androidPackage: 'com.fyxo.restartmatrimony',
  easProjectId: 'a6a2f6d7-2916-4cf2-a8d4-56d84224c176',
} as const;

const label = ENV_LABELS[appEnv];
const displayName = label ? `${APP.name} (${label})` : APP.name;

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: displayName,
  slug: APP.slug,
  owner: APP.owner,
  version: APP.version,
  scheme: APP.scheme,
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  icon: './assets/images/icon.png',

  ios: {
    ...config.ios,
    bundleIdentifier: APP.iosBundleId,
    buildNumber: APP.iosBuildNumber,
    supportsTablet: false,
    infoPlist: {
      ...config.ios?.infoPlist,
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: APP.androidPackage,
    adaptiveIcon: {
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
      backgroundColor: '#FFFFFF',
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    bundler: 'metro',
    favicon: './assets/images/favicon.png',
  },

  plugins: [
    'expo-router',
    'expo-status-bar',
    'expo-secure-store',
    [
      'expo-splash-screen',
      {
        image: './assets/images/icon.png',
        imageWidth: 100,
        resizeMode: 'contain',
        backgroundColor: '#FFFFFF',
      },
    ],
    'expo-image',
    [
      'expo-image-picker',
      {
        photosPermission:
          'Allow Restart Matrimony to access your photos so you can add profile pictures.',
        cameraPermission:
          'Allow Restart Matrimony to use the camera so you can take a profile photo.',
        microphonePermission: false,
      },
    ],
    'expo-font',
  ],

  experiments: { typedRoutes: true },
  extra: {
    appEnv,
    eas: { projectId: APP.easProjectId },
  },
});