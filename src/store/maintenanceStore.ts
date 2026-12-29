import { create } from "zustand";

import { fetchMaintenance } from "@/api/health";

type MaintenanceState = {
  /** False until the first answer after opening the app. */
  isChecked: boolean;
  isUnderMaintenance: boolean;
  check: () => Promise<void>;
};

let pending: Promise<void> | null = null;

export const useMaintenanceStore = create<MaintenanceState>()((set) => ({
  isChecked: false,
  isUnderMaintenance: false,

  check: () => {
    pending ??= fetchMaintenance()
      .then((answer) =>
        // Without an answer nothing changes: being offline never locks the app,
        // and never ends maintenance early.
        set(
          answer === null
            ? { isChecked: true }
            : { isChecked: true, isUnderMaintenance: answer },
        ),
      )
      .finally(() => {
        pending = null;
      });
    return pending;
  },
}));
