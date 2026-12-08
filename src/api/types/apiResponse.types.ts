
/**
 * Standard successful API response.
 */
export interface ApiResponse<T> {
    success: true;
    message: string;
    data: T;
    meta?: ApiResponseMeta;
}

/**
 * Optional metadata returned by paginated APIs.
 */
export interface ApiResponseMeta {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
    hasNextPage?: boolean;
    hasPreviousPage?: boolean;
    nextCursor?: string | null;
    previousCursor?: string | null;

    // Allows additional metadata fields from the backend.
    [key: string]: unknown;
}

/**
 * Helper type for an API response whose data is an array.
 */
export type ApiListResponse<T> = ApiResponse<T[]>;

/**
 * Helper type for APIs that return an object with a known shape.
 */
export type ApiData<T> = T;
