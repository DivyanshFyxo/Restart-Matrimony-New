
import { AxiosError, isAxiosError } from 'axios';
import { ZodError } from 'zod';

import type {
    ApiErrorResponse,
    ApiValidationDetail,
} from '../types/apiError.types';


export class ApiClientError extends Error {
    public readonly status: number | undefined;
    public readonly code: string | undefined;
    public readonly details: ApiValidationDetail[];
    public readonly isNetworkError: boolean;
    public readonly isTimeout: boolean;
    public readonly originalError: unknown;

    constructor(params: {
        message: string;
        status?: number;
        code?: string;
        details?: ApiValidationDetail[];
        isNetworkError?: boolean;
        isTimeout?: boolean;
        originalError?: unknown;
    }) {
        super(params.message);

        this.name = 'ApiClientError';
        this.status = params.status;
        this.code = params.code;
        this.details = params.details ?? [];
        this.isNetworkError = params.isNetworkError ?? false;
        this.isTimeout = params.isTimeout ?? false;
        this.originalError = params.originalError;

        Object.setPrototypeOf(this, ApiClientError.prototype);
    }
}

/**
 * Safely checks whether a value is a plain object.
 */
const isRecord = (
    value: unknown,
): value is Record<string, unknown> => {
    return (
        typeof value === 'object' &&
        value !== null &&
        !Array.isArray(value)
    );
};

/**
 * Extract validation details from backend response.
 */
const extractValidationDetails = (
    value: unknown,
): ApiValidationDetail[] => {
    if (!Array.isArray(value)) {
        return [];
    }

    return value.filter(
        (item): item is ApiValidationDetail => {
            return (
                isRecord(item) &&
                typeof item.field === 'string' &&
                typeof item.message === 'string'
            );
        },
    );
};

/**
 * Extract backend error information.
 */
const extractBackendError = (
    data: unknown,
): {
    message?: string;
    code?: string;
    details: ApiValidationDetail[];
} => {
    if (!isRecord(data)) {
        return { details: [] };
    }

    const backendData = data as Partial<ApiErrorResponse>;

    const nestedError = isRecord(data.error)
        ? data.error
        : undefined;

    const message =
        typeof backendData.message === 'string'
            ? backendData.message
            : undefined;

    const code =
        typeof nestedError?.code === 'string'
            ? nestedError.code
            : undefined;

    const details = extractValidationDetails(
        nestedError?.details,
    );

    return {
        message,
        code,
        details,
    };
};

/**
 * Get a user-friendly message from HTTP status.
 */
const getHttpErrorMessage = (status: number): string => {
    switch (status) {
        case 400:
            return 'Invalid request. Please check your information.';

        case 401:
            return 'Your session has expired. Please sign in again.';

        case 403:
            return 'You do not have permission to perform this action.';

        case 404:
            return 'The requested information was not found.';

        case 408:
            return 'Request timed out. Please try again.';

        case 409:
            return 'This information already exists or conflicts with another request.';

        case 413:
            return 'This image is too large to upload. Please choose a smaller image.';

        case 422:
            return 'Please check the information you entered.';

        case 429:
            return 'Too many requests. Please try again later.';

        case 500:
            return 'Something went wrong on our server.';

        case 502:
        case 503:
        case 504:
            return 'The server is temporarily unavailable. Please try again later.';

        default:
            if (status >= 500) {
                return 'Server error. Please try again later.';
            }

            return 'Something went wrong. Please try again.';
    }
};

/**
 * Convert any error into ApiClientError.
 *
 * This is the main function used by API services.
 */
export const normalizeApiError = (
    error: unknown,
): ApiClientError => {
    // Already normalized.
    if (error instanceof ApiClientError) {
        return error;
    }

    // Axios errors.
    if (isAxiosError(error)) {
        const axiosError = error as AxiosError<unknown>;

        const status = axiosError.response?.status;
        const responseData = axiosError.response?.data;

        const backendError = extractBackendError(responseData);

        // Timeout errors.
        const isTimeout =
            axiosError.code === 'ECONNABORTED' ||
            axiosError.code === 'ETIMEDOUT';

        if (isTimeout) {
            return new ApiClientError({
                message: 'Request timed out. Please check your connection and try again.',
                status,
                code: axiosError.code,
                isTimeout: true,
                originalError: error,
            });
        }

        // Network errors without an HTTP response.
        if (!axiosError.response) {
            return new ApiClientError({
                message: 'Unable to connect to the server. Please check your internet connection.',
                code: axiosError.code,
                isNetworkError: true,
                originalError: error,
            });
        }

        return new ApiClientError({
            message:
                backendError.message ??
                (status !== undefined
                    ? getHttpErrorMessage(status)
                    : 'Something went wrong. Please try again.'),
            status,
            code: backendError.code,
            details: backendError.details,
            originalError: error,
        });
    }

    // The server answered with something else than expected. The message of
    // this error is raw JSON, so it is not for people.
    if (error instanceof ZodError) {
        return new ApiClientError({
            message: 'Something went wrong. Please try again.',
            originalError: error,
        });
    }

    // Standard JavaScript errors.
    if (error instanceof Error) {
        return new ApiClientError({
            message: error.message || 'An unexpected error occurred.',
            originalError: error,
        });
    }

    // Unknown error types.
    return new ApiClientError({
        message: 'An unexpected error occurred. Please try again.',
        originalError: error,
    });
};

/**
 * Get only the user-friendly error message.
 */
export const getErrorMessage = (
    error: unknown,
): string => {
    return normalizeApiError(error).message;
};

/**
 * Convert validation details into a field-based object.
 *
 * Example:
 * {
 *   phone: 'Invalid phone number',
 *   email: 'Invalid email address'
 * }
 */
export const getValidationErrors = (
    error: unknown,
): Record<string, string> => {
    const normalizedError = normalizeApiError(error);

    return normalizedError.details.reduce<
        Record<string, string>
    >((result, detail) => {
        result[detail.field] = detail.message;
        return result;
    }, {});
};

/**
 * Message for a form: what is wrong with a field when the server says so,
 * instead of a general "Validation failed".
 */
export const getFormErrorMessage = (
    error: unknown,
): string => {
    const { details, message } = normalizeApiError(error);
    return details[0]?.message || message;
};

/**
 * Check whether an error is a network error.
 */
export const isNetworkError = (
    error: unknown,
): boolean => {
    return normalizeApiError(error).isNetworkError;
};

/**
 * Check whether an error is a timeout.
 */
export const isTimeoutError = (
    error: unknown,
): boolean => {
    return normalizeApiError(error).isTimeout;
};

/**
 * Check whether an API error has a specific HTTP status.
 */
export const hasHttpStatus = (
    error: unknown,
    status: number,
): boolean => {
    return normalizeApiError(error).status === status;
};

/**
 * Check whether the API refused because the member's own profile is incomplete.
 */
export const isIncompleteProfileError = (
    error: unknown,
): boolean => {
    const { status, message } = normalizeApiError(error);
    return status === 404 && /complete your profile/i.test(message);
};

/**
 * Check whether an API error has a specific backend code.
 */
export const hasApiErrorCode = (
    error: unknown,
    code: string,
): boolean => {
    return normalizeApiError(error).code === code;
};
