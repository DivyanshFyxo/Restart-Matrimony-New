
import { ApiResponse, ApiResponseMeta } from '../types/apiResponse.types';
import { ApiClientError } from './errorHandler';



/**
 * Extract successful API response data.
 *
 * Example:
 * const profile = parseApiResponse<User>(response.data);
 */
export const parseApiResponse = <T>(
    response: unknown,
): ApiResponse<T> => {
    if (
        typeof response !== 'object' ||
        response === null ||
        Array.isArray(response)
    ) {
        throw new ApiClientError({
            message: 'Invalid response received from the server.',
            code: 'INVALID_API_RESPONSE',
        });
    }

    const payload = response as Record<string, unknown>;

    if (typeof payload.success !== 'boolean') {
        throw new ApiClientError({
            message: 'Invalid response format received from the server.',
            code: 'INVALID_API_RESPONSE',
        });
    }

    if (!payload.success) {
        throw new ApiClientError({
            message:
                typeof payload.message === 'string'
                    ? payload.message
                    : 'The request could not be completed.',
            code: 'API_REQUEST_FAILED',
        });
    }

    if (!('data' in payload)) {
        throw new ApiClientError({
            message: 'The server response is missing data.',
            code: 'MISSING_API_DATA',
        });
    }

    return {
        success: true,
        message:
            typeof payload.message === 'string'
                ? payload.message
                : 'Request successful.',
        data: payload.data as T,
        ...(payload.meta &&
            typeof payload.meta === 'object' &&
            !Array.isArray(payload.meta)
            ? { meta: payload.meta as ApiResponseMeta }
            : {}),
    };
};

/**
 * Extract only the data property.
 */
export const extractApiData = <T>(
    response: unknown,
): T => {
    return parseApiResponse<T>(response).data;
};

/**
 * Extract the backend success message.
 */
export const extractApiMessage = (
    response: unknown,
): string => {
    return parseApiResponse<unknown>(response).message;
};

/**
 * Extract pagination metadata.
 */
export const extractApiMeta = (
    response: unknown,
): ApiResponseMeta | undefined => {
    return parseApiResponse<unknown>(response).meta;
};

/**
 * Check whether the response represents a successful API response.
 */
export const isSuccessfulApiResponse = (
    response: unknown,
): response is ApiResponse<unknown> => {
    if (
        typeof response !== 'object' ||
        response === null ||
        Array.isArray(response)
    ) {
        return false;
    }

    const payload = response as Record<string, unknown>;

    return (
        payload.success === true &&
        'data' in payload
    );
};
