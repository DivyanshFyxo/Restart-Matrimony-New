import type { ConfigContext, ExpoConfig } from "expo/config";

/** True when google-services.json (FCM credentials) sits at the project root. */
function hasGoogleServicesFile(): boolean {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- config runs in Node without @types/node
    const fs = require("fs") as { existsSync(path: string): boolean };
    return fs.existsSync("google-services.json");
  } catch {
    return false;
  }
}

const APP_ENVIRONMENTS = ["development", "preview", "production"] as const;
type AppEnvironment = (typeof APP_ENVIRONMENTS)[number];

const ENV_LABELS: Record<AppEnvironment, string | null> = {
  development: "Dev",
  preview: "Preview",
  production: null,
};

const APP_ENV = process.env.APP_ENV ?? "development";
const appEnv: AppEnvironment = APP_ENVIRONMENTS.includes(
  APP_ENV as AppEnvironment,
)
  ? (APP_ENV as AppEnvironment)
  : "development";

const APP = {
  name: "Restart Matrimony",
  slug: "restart-matrimony",
  owner: "divyansh.kr",
  scheme: "restart-matrimony",
  iosBundleId: "com.fyxo.restartmatrimonyapp",
  androidPackage: "com.fyxo.restartmatrimony",
  easProjectId: "a6a2f6d7-2916-4cf2-a8d4-56d84224c176",
} as const;

const label = ENV_LABELS[appEnv];
const displayName = label ? `${APP.name} (${label})` : APP.name;

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: displayName,
  slug: APP.slug,
  owner: APP.owner,
  scheme: APP.scheme,
  orientation: "portrait",
  userInterfaceStyle: "light",
  icon: "./assets/images/icon.png",

  ios: {
    ...config.ios,
    bundleIdentifier: APP.iosBundleId,
    supportsTablet: false,
    infoPlist: {
      ...config.ios?.infoPlist,
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    ...config.android,
    package: APP.androidPackage,
    // FCM credentials (Firebase console → Android app com.fyxo.restartmatrimony).
    // Picked up automatically once google-services.json is placed at the root;
    // until then push-token registration is skipped gracefully. Rebuild the
    // dev client after adding the file for it to take effect.
    ...(hasGoogleServicesFile()
      ? { googleServicesFile: "./google-services.json" }
      : {}),
    adaptiveIcon: {
      foregroundImage: "./assets/images/android-icon-foreground.png",
      backgroundImage: "./assets/images/android-icon-background.png",
      monochromeImage: "./assets/images/android-icon-monochrome.png",
      backgroundColor: "#FFFFFF",
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    bundler: "metro",
    favicon: "./assets/images/favicon.png",
  },

  plugins: [
    "expo-router",
    "expo-status-bar",
    "expo-secure-store",
    [
      "expo-splash-screen",
      {
        image: "./assets/images/icon.png",
        imageWidth: 100,
        resizeMode: "contain",
        backgroundColor: "#FFFFFF",
      },
    ],
    "expo-image",
    "expo-notifications",
    [
      "expo-image-picker",
      {
        photosPermission:
          "Allow Restart Matrimony to access your photos so you can add profile pictures.",
        cameraPermission:
          "Allow Restart Matrimony to use the camera so you can take a profile photo.",
        microphonePermission: false,
      },
    ],
    "expo-font",
  ],

  experiments: { typedRoutes: true },
  extra: {
    appEnv,
    eas: { projectId: APP.easProjectId },
  },
});
