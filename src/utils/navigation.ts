/**
 * Shared navigation helpers used across screens.
 */

import { router as appRouter, useRouter } from "expo-router";

import { useSideNavStore } from "@/store/sideNavStore";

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

/**
 * Opens the Discover tab from any screen. Forgets the drawer's return path
 * first; otherwise landing on the tab the drawer was opened from would reopen
 * the drawer on top of it.
 */
export function openDiscover(): void {
  useSideNavStore.getState().clearReturn();
  appRouter.dismissTo("/(tabs)/matches");
}
