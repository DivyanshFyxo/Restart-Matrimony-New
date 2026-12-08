// --------------------------------------------------
// Axios API Client
// --------------------------------------------------

export { apiClient } from './client';

// --------------------------------------------------
// Token Management
// --------------------------------------------------

export {
    getAccessToken,
    getRefreshToken,
    saveTokens,
    clearTokens,
} from './tokenManager';

// --------------------------------------------------
// Token Refresh
// --------------------------------------------------

export {
    refreshAccessToken,
} from './refreshToken';

// --------------------------------------------------
// API Interceptors
// --------------------------------------------------

export {
    installApiInterceptors,
} from './interceptors';

// --------------------------------------------------
// API Configuration
// --------------------------------------------------

export {
    isPublicAuthEndpoint,
} from './apiConfig';

// --------------------------------------------------
// API Error Handling
// --------------------------------------------------

export {
    ApiClientError,
    normalizeApiError,
    getErrorMessage,
    getValidationErrors,
    isNetworkError,
    isTimeoutError,
    hasHttpStatus,
    hasApiErrorCode,
} from './errorHandler';

// --------------------------------------------------
// API Response Handling
// --------------------------------------------------

export {
    parseApiResponse,
    extractApiData,
    extractApiMessage,
    extractApiMeta,
    isSuccessfulApiResponse,
} from './apiResponse';

// --------------------------------------------------
// API Types
// --------------------------------------------------

export type {
    ApiResponse,
    ApiResponseMeta,
} from '../types/apiResponse.types';

export type {
    ApiValidationDetail,
} from '../types/apiError.types';
