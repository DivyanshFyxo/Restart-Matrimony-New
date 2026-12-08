
import { z } from 'zod';

/**
 * ============================================================
 * RESTART MATRIMONY - ENVIRONMENT CONFIGURATION
 * ============================================================
 *
 * Responsibilities:
 * 1. Read Expo public environment variables.
 * 2. Validate URLs and configuration values.
 * 3. Detect development and production environments.
 * 4. Configure mock API mode.
 * 5. Provide one typed environment object to the application.
 *
 * IMPORTANT:
 * EXPO_PUBLIC_* values are bundled into the application.
 * Never store private API keys, passwords or secrets here.
 */

// ------------------------------------------------------------
// 1. DEFAULT CONFIGURATION
// ------------------------------------------------------------

const DEFAULT_TIMEOUT_MS = 15_000;

const MOCK_API_URL = 'http://localhost';

const MAX_TIMEOUT_MS = 120_000;

// ------------------------------------------------------------
// 2. BOOLEAN CONFIGURATION
// ------------------------------------------------------------

const TRUE_VALUES = new Set([
  'true',
  '1',
  'yes',
  'on',
]);

const BOOLEAN_VALUES = [
  'true',
  'false',
  '1',
  '0',
  'yes',
  'no',
  'on',
  'off',
] as const;

// ------------------------------------------------------------
// 3. HELPER FUNCTIONS
// ------------------------------------------------------------

/**
 * Convert empty strings into undefined.
 *
 * Example:
 * ''       -> undefined
 * '   '    -> undefined
 * 'hello'  -> 'hello'
 */
const blankToUndefined = (value: unknown): unknown => {
  if (typeof value === 'string' && value.trim() === '') {
    return undefined;
  }

  return value;
};

/**
 * Remove trailing slashes from URLs.
 *
 * Example:
 * https://example.com/
 * becomes:
 * https://example.com
 */
function normalizeUrl(url: string): string {
  return url.replace(/\/+$/, '');
}

/**
 * Add the HTTPS scheme when a bare host was provided.
 *
 * Example:
 * api.example.com/v1
 * becomes:
 * https://api.example.com/v1
 *
 * Values that already declare a scheme are left untouched.
 */
function ensureUrlScheme(value: unknown): unknown {
  if (typeof value !== 'string') {
    return value;
  }

  const trimmed = value.trim();

  if (trimmed === '') {
    return trimmed;
  }

  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed);

  return hasScheme ? trimmed : `https://${trimmed}`;
}

// ------------------------------------------------------------
// 4. URL VALIDATION
// ------------------------------------------------------------

/**
 * Validate URLs.
 *
 * Production:
 * HTTPS is mandatory.
 *
 * Development:
 * HTTPS and HTTP are allowed.
 */
const optionalUrl = z.preprocess(
  ensureUrlScheme,
  z.preprocess(
    blankToUndefined,
    z
      .url()
      .refine(
        (value) => {
          const isHttps = /^https:\/\//i.test(value);

          const isDevelopmentHttp =
            __DEV__ && /^http:\/\//i.test(value);

          return isHttps || isDevelopmentHttp;
        },
        {
          message:
            'Use a valid HTTPS URL. HTTP is allowed only in development.',
        },
      )
      .optional(),
  ),
);

// ------------------------------------------------------------
// 5. BOOLEAN VALIDATION
// ------------------------------------------------------------

/**
 * Environment variables are strings.
 *
 * This converts string values into JavaScript booleans.
 *
 * true  -> true
 * false -> false
 * 1     -> true
 * 0     -> false
 * yes   -> true
 * no    -> false
 */
const optionalFlag = z.preprocess(
  blankToUndefined,
  z
    .enum(BOOLEAN_VALUES)
    .transform((value) => TRUE_VALUES.has(value))
    .optional(),
);

// ------------------------------------------------------------
// 6. API TIMEOUT VALIDATION
// ------------------------------------------------------------

/**
 * Timeout must be a positive integer.
 *
 * Minimum: 1 ms
 * Maximum: 120000 ms (2 minutes)
 */
const optionalPositiveInt = z.preprocess(
  blankToUndefined,
  z.coerce
    .number()
    .int()
    .positive()
    .max(MAX_TIMEOUT_MS)
    .optional(),
);

// ------------------------------------------------------------
// 7. ENVIRONMENT SCHEMA
// ------------------------------------------------------------

/**
 * All environment variables used by Restart.
 *
 * Optional variables have safe defaults where appropriate.
 */
const envSchema = z.object({
  apiUrl: optionalUrl,

  chatBotApiUrl: optionalUrl,

  applicationName: z
    .string()
    .trim()
    .min(1)
    .default('Restart Matrimony'),

  applicationVersion: z
    .string()
    .trim()
    .min(1)
    .default('1.0.0'),

  mockApi: optionalFlag,

  requestTimeoutMs: optionalPositiveInt,
});

// ------------------------------------------------------------
// 8. ENVIRONMENT TYPES
// ------------------------------------------------------------

export type AppEnvironment = 'development' | 'production';

/**
 * Application environment type.
 *
 * Import this type wherever configuration types are needed.
 */
export type Env = {
  apiUrl: string;

  chatBotApiUrl?: string;

  applicationName: string;

  applicationVersion: string;

  mockApi: boolean;

  requestTimeoutMs: number;

  appEnv: AppEnvironment;

  isDevelopment: boolean;

  isProduction: boolean;
};

// ------------------------------------------------------------
// 9. ERROR FORMATTER
// ------------------------------------------------------------

/**
 * Format Zod errors into readable messages.
 */
function formatIssues(error: z.ZodError): string {
  return error.issues
    .map((issue) => {
      const field = issue.path.join('.') || 'environment';

      return `  - ${field}: ${issue.message}`;
    })
    .join('\n');
}

// ------------------------------------------------------------
// 10. RESOLVE ENVIRONMENT
// ------------------------------------------------------------

/**
 * Convert validated environment variables into
 * the final application configuration.
 */
function resolveEnv(
  input: z.output<typeof envSchema>,
): Env {
  const appEnv: AppEnvironment = __DEV__
    ? 'development'
    : 'production';

  /**
   * Mock API is automatically enabled in development
   * when no real API URL is configured.
   *
   * An explicit EXPO_PUBLIC_MOCK_API value overrides
   * this default.
   */
  const mockApi =
    input.mockApi ??
    (appEnv === 'development' && !input.apiUrl);

  /**
   * Never allow mock mode in production.
   */
  if (appEnv === 'production' && mockApi) {
    throw new Error(
      '[env] Mock API mode is not allowed in production.',
    );
  }

  /**
   * Real API URL is mandatory when mock mode is disabled.
   */
  if (!input.apiUrl && !mockApi) {
    throw new Error(
      '[env] EXPO_PUBLIC_API_URL is required. ' +
      'Configure your backend URL in the environment.',
    );
  }

  /**
   * Warn developers when using mock mode.
   */
  if (mockApi) {
    console.warn(
      '[env] Mock API mode is enabled. ' +
      'Real backend requests will not be used.',
    );
  }

  /**
   * Return the final typed configuration.
   */
  return {
    apiUrl: input.apiUrl
      ? normalizeUrl(input.apiUrl)
      : MOCK_API_URL,

    chatBotApiUrl: input.chatBotApiUrl
      ? normalizeUrl(input.chatBotApiUrl)
      : undefined,

    applicationName: input.applicationName,

    applicationVersion: input.applicationVersion,

    mockApi,

    requestTimeoutMs:
      input.requestTimeoutMs ?? DEFAULT_TIMEOUT_MS,

    appEnv,

    isDevelopment: appEnv === 'development',

    isProduction: appEnv === 'production',
  };
}

// ------------------------------------------------------------
// 11. READ EXPO ENVIRONMENT VARIABLES
// ------------------------------------------------------------

/**
 * IMPORTANT:
 * Keep all process.env references static.
 *
 * Do not use:
 * process.env[name]
 * process.env['EXPO_PUBLIC_API_URL']
 *
 * Expo needs statically written property references.
 */
const parsed = envSchema.safeParse({
  apiUrl: process.env.EXPO_PUBLIC_API_URL,

  chatBotApiUrl: process.env.EXPO_PUBLIC_CHATBOT_URL,

  applicationName:
    process.env.EXPO_PUBLIC_APPLICATION_NAME,

  applicationVersion:
    process.env.EXPO_PUBLIC_APPLICATION_VERSION,

  mockApi:
    process.env.EXPO_PUBLIC_MOCK_API,

  requestTimeoutMs:
    process.env.EXPO_PUBLIC_API_TIMEOUT_MS,
});

// ------------------------------------------------------------
// 12. VALIDATION FAILURE
// ------------------------------------------------------------

/**
 * Stop application startup when configuration is invalid.
 */
if (!parsed.success) {
  throw new Error(
    '[env] Invalid environment configuration:\n' +
    formatIssues(parsed.error) +
    '\nCheck your .env file and .env.example.',
  );
}

// ------------------------------------------------------------
// 13. EXPORT FINAL ENVIRONMENT
// ------------------------------------------------------------

/**
 * Import this object anywhere in the application.
 *
 * Example:
 * import { env } from '@/config/env';
 */
export const env: Env = resolveEnv(parsed.data);
