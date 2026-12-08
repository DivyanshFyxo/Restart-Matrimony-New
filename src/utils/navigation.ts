/**
 * Shared navigation helpers used across screens.
 */

import { useRouter } from "expo-router";

type AppRouter = ReturnType<typeof useRouter>;

/**
 * Standard back navigation with a fallback to home when there's no previous
 * screen. Use this everywhere instead of inlining the same `router.back()`
 * logic in every screen.
 */
export function navigateBack(router: AppRouter): void {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace("/home");
  }
}
