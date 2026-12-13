import type {
  AxiosError,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios';

/**
 * API debug logger.
 *
 * Logs one request block when an API call starts and one result block when it
 * finishes. Each block includes:
 * - the currently focused screen (set by the root layout)
 * - HTTP method and full URL, including query params
 * - request payload
 * - response payload or error details
 *
 * Logging is intentionally development-only. Secrets such as passwords, OTPs
 * and tokens are masked even in development.
 */

const IS_API_LOGGING_ENABLED = __DEV__;

const SENSITIVE_KEY_PATTERN =
  /password|passwd|otp|token|secret|authorization|apikey|api_key/i;

const REDACTED = '[REDACTED]';

const UNKNOWN_SCREEN = '(unknown screen)';

export type ApiLogMeta = {
  id: number;
  startedAt: number;
  screen: string;
};

declare module 'axios' {
  interface AxiosRequestConfig {
    apiLog?: ApiLogMeta;
  }
}

let activeScreen = UNKNOWN_SCREEN;
let requestCounter = 0;

/** Keep the most recent Expo Router pathname for API log correlation. */
export const setActiveScreen = (screen: string): void => {
  activeScreen = screen.trim() || UNKNOWN_SCREEN;
};

/** Read the pathname currently attached to API logs. */
export const getActiveScreen = (): string => activeScreen;

const maskSensitiveValues = (
  value: unknown,
  key?: string,
): unknown => {
  if (key && SENSITIVE_KEY_PATTERN.test(key)) {
    return REDACTED;
  }

  if (value === null || value === undefined) {
    return value;
  }

  if (typeof FormData !== 'undefined' && value instanceof FormData) {
    return '[FormData]';
  }

  if (Array.isArray(value)) {
    return value.map((item) => maskSensitiveValues(item));
  }

  if (typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(
        ([entryKey, entryValue]) => [
          entryKey,
          maskSensitiveValues(entryValue, entryKey),
        ],
      ),
    );
  }

  return value;
};

const formatValue = (value: unknown): string => {
  if (value === undefined || value === null) {
    return '(none)';
  }

  try {
    const serialized = JSON.stringify(
      maskSensitiveValues(value),
      null,
      2,
    );

    return serialized ?? String(value);
  } catch {
    return String(value);
  }
};

const indentBlock = (value: string): string =>
  value
    .split('\n')
    .map((line) => `  ${line}`)
    .join('\n');

const appendQueryParams = (
  url: URL,
  params: unknown,
): void => {
  if (!params) {
    return;
  }

  if (params instanceof URLSearchParams) {
    params.forEach((value, key) => {
      url.searchParams.append(key, value);
    });
    return;
  }

  if (typeof params !== 'object') {
    return;
  }

  for (const [key, value] of Object.entries(
    params as Record<string, unknown>,
  )) {
    if (value === null || value === undefined) {
      continue;
    }

    if (Array.isArray(value)) {
      value.forEach((item) => {
        url.searchParams.append(key, String(item));
      });
    } else if (typeof value === 'object') {
      url.searchParams.set(key, JSON.stringify(value));
    } else {
      url.searchParams.append(key, String(value));
    }
  }
};

const resolveUrl = (
  config?: InternalAxiosRequestConfig,
): string => {
  if (!config) {
    return '(unknown url)';
  }

  const requestUrl = config.url ?? '';
  const baseUrl = config.baseURL?.replace(/\/+$/, '');
  const isAbsoluteUrl = /^[a-z][a-z\d+\-.]*:\/\//i.test(
    requestUrl,
  );

  // Match Axios' own URL joining. `new URL('/path', baseUrl)` would drop a
  // version prefix such as `/api/v1`, which made logged URLs misleading.
  const fullUrl = isAbsoluteUrl
    ? requestUrl
    : baseUrl
      ? `${baseUrl}/${requestUrl.replace(/^\/+/, '')}`
      : requestUrl;

  try {
    const url = new URL(fullUrl, 'http://logger.local');

    appendQueryParams(url, config.params);

    if (!baseUrl && !isAbsoluteUrl) {
      return `${url.pathname}${url.search}`;
    }

    return url.toString();
  } catch {
    return [baseUrl ?? '', requestUrl]
      .filter(Boolean)
      .join('/');
  }
};

const resolveMethod = (
  config?: InternalAxiosRequestConfig,
): string => config?.method?.toUpperCase() ?? 'GET';

const printApiBlock = (
  title: string,
  rows: string[],
): void => {
  const divider = '='.repeat(72);

  console.log(
    `\n${divider}\n${title}\n${divider}\n${rows.join(
      '\n',
    )}\n${divider}`,
  );
};

const getLogIdentity = (
  config?: InternalAxiosRequestConfig,
): { id: string; screen: string; duration: string } => {
  const meta = config?.apiLog;

  return {
    id: meta ? `#${meta.id}` : '#?',
    screen: meta?.screen ?? activeScreen,
    duration: meta ? `${Date.now() - meta.startedAt}ms` : 'n/a',
  };
};

/**
 * Attach correlation metadata to a request and log its outgoing details.
 * Call from the Axios request interceptor.
 */
export const beginApiLog = (
  config: InternalAxiosRequestConfig,
): InternalAxiosRequestConfig => {
  if (!IS_API_LOGGING_ENABLED) {
    return config;
  }

  requestCounter += 1;

  config.apiLog = {
    id: requestCounter,
    startedAt: Date.now(),
    screen: activeScreen,
  };

  printApiBlock(`API REQUEST ${config.apiLog.id}`, [
    `Screen : ${config.apiLog.screen}`,
    `Method : ${resolveMethod(config)}`,
    `URL    : ${resolveUrl(config)}`,
    `Payload:\n${indentBlock(formatValue(config.data))}`,
  ]);

  return config;
};

/**
 * Log a successful response. Call from the Axios response interceptor.
 */
export const logApiResponse = (
  response: AxiosResponse,
): void => {
  if (!IS_API_LOGGING_ENABLED) {
    return;
  }

  const config = response.config as
    | InternalAxiosRequestConfig
    | undefined;
  const { id, screen, duration } = getLogIdentity(config);

  const status = [String(response.status), response.statusText?.trim()]
    .filter(Boolean)
    .join(' ');

  printApiBlock(
    `API RESPONSE ${id} ${status} (${duration})`,
    [
      `Screen  : ${screen}`,
      `Method  : ${resolveMethod(config)}`,
      `URL     : ${resolveUrl(config)}`,
      `Payload :\n${indentBlock(formatValue(config?.data))}`,
      `Response:\n${indentBlock(formatValue(response.data))}`,
    ],
  );
};

/**
 * Log a failed response or network error. Call from the Axios error interceptor.
 */
export const logApiError = (error: AxiosError): void => {
  if (!IS_API_LOGGING_ENABLED) {
    return;
  }

  const config = (error.config ??
    error.response?.config) as
    | InternalAxiosRequestConfig
    | undefined;
  const { id, screen, duration } = getLogIdentity(config);

  const status = error.response
    ? `${error.response.status} ${error.response.statusText}`
    : error.code ?? 'NETWORK_ERROR';

  printApiBlock(`API ERROR ${id} ${status} (${duration})`, [
    `Screen  : ${screen}`,
    `Method  : ${resolveMethod(config)}`,
    `URL     : ${resolveUrl(config)}`,
    `Payload :\n${indentBlock(formatValue(config?.data))}`,
    `Message : ${error.message}`,
    `Response:\n${indentBlock(
      formatValue(error.response?.data ?? null),
    )}`,
  ]);
};
