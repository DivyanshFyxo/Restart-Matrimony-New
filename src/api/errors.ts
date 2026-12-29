/**
 * Shared error helpers for screens and hooks.
 *
 * The implementation lives with the API client; this module is the stable
 * import path used by UI code (`@/api/errors`).
 */
export {
    ApiClientError,
    getErrorMessage,
    getFormErrorMessage,
    getValidationErrors,
    hasApiErrorCode,
    hasHttpStatus,
    isNetworkError,
    isTimeoutError,
    normalizeApiError,
} from './client/errorHandler';
