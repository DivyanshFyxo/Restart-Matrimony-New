import Constants from "expo-constants";

/** The version of this build. It is set in .env and read by app.config.ts. */
export const APP_VERSION = Constants.expoConfig?.version ?? "";
