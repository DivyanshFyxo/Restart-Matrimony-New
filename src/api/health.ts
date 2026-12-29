import axios from "axios";

import { env } from "@/config/env";

/** The app waits for this answer when it opens, so it must not take long. */
const HEALTH_TIMEOUT_MS = 4_000;

/**
 * Whether the server is under maintenance, or null when it gave no clear answer
 * (offline, too slow). Called without the sign-in token, at /health, which is
 * outside /api/v1.
 */
export async function fetchMaintenance(): Promise<boolean | null> {
  if (env.mockApi) return false;
  try {
    const { data } = await axios.get<{ data?: { maintenance?: unknown } }>(
      `${env.apiUrl.replace(/\/+$/, "")}/health`,
      {
        timeout: HEALTH_TIMEOUT_MS,
        headers: { Accept: "application/json", "Cache-Control": "no-cache" },
        // The answer may come with an error status such as 503.
        validateStatus: () => true,
      },
    );
    if (typeof data?.data !== "object" || data.data === null) return null;
    return data.data.maintenance === true;
  } catch {
    return null;
  }
}
