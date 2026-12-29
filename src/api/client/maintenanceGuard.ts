import { AxiosError, type InternalAxiosRequestConfig } from "axios";

import { useMaintenanceStore } from "@/store/maintenanceStore";

const MAINTENANCE_CODE = "ERR_MAINTENANCE";

/** Stops a request before it leaves the phone while the server is under maintenance. */
export function blockDuringMaintenance(
  config: InternalAxiosRequestConfig,
): InternalAxiosRequestConfig {
  const isHealthCheck = /\/health$/.test(config.url ?? "");
  if (useMaintenanceStore.getState().isUnderMaintenance && !isHealthCheck) {
    throw new AxiosError(
      "Restart Matrimony is under maintenance. Please try again soon.",
      MAINTENANCE_CODE,
      config,
    );
  }
  return config;
}

export const isBlockedByMaintenance = (error: AxiosError): boolean =>
  error.code === MAINTENANCE_CODE;
