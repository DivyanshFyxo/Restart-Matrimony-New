import { Stack } from "expo-router";

/** One shared stack for every side-menu screen; each screen draws its own header. */
export default function SettingsLayout() {
  return (
    <Stack
      screenOptions={{ headerShown: false, animation: "slide_from_right" }}
    />
  );
}
