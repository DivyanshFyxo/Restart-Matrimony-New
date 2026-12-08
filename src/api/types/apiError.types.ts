
/**
 * A single backend validation error.
 *
 * Example:
 * {
 *   field: "mobile",
 *   message: "Mobile number is invalid"
 * }
 */
export interface ApiValidationDetail {
    field: string;
    message: string;
}

/**
 * Nested error information returned by the backend.
 */
export interface ApiErrorPayload {
    code?: string;
    details?: ApiValidationDetail[];

    [key: string]: unknown;
}

/**
 * Standard backend error response.
 */
export interface ApiErrorResponse {
    success: false;
    message: string;
    error: ApiErrorPayload;
}
