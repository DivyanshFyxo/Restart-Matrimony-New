import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { AppState } from "react-native";

import { useMaintenanceStore } from "@/store/maintenanceStore";

/** How often to look again while the maintenance screen is showing. */
const RECHECK_MS = 30_000;

/** Asks the server when the app opens, comes back to the front, or is waiting. */
export function useMaintenanceCheck() {
  const isChecked = useMaintenanceStore((s) => s.isChecked);
  const isUnderMaintenance = useMaintenanceStore((s) => s.isUnderMaintenance);
  const check = useMaintenanceStore((s) => s.check);
  const queryClient = useQueryClient();

  useEffect(() => {
    void check();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void check();
    });
    return () => subscription.remove();
  }, [check]);

  useEffect(() => {
    if (!isUnderMaintenance) return;
    const timer = setInterval(() => void check(), RECHECK_MS);
    return () => {
      clearInterval(timer);
      // It is over: load again what was blocked meanwhile.
      void queryClient.invalidateQueries();
    };
  }, [isUnderMaintenance, check, queryClient]);

  return { isChecked, isUnderMaintenance };
}
