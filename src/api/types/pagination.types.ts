
/**
 * Page-based pagination parameters.
 */
export interface PagePaginationParams {
    page?: number;
    limit?: number;
}

/**
 * Cursor-based pagination parameters.
 */
export interface CursorPaginationParams {
    cursor?: string | null;
    limit?: number;
}

/**
 * Use this when an endpoint supports either pagination style.
 */
export type PaginationParams =
    | PagePaginationParams
    | CursorPaginationParams;

/**
 * Generic pagination result for application-level use.
 *
 * The actual backend response shape should be mapped
 * to this type only after checking that endpoint's response.
 */
export interface PaginatedResult<T> {
    items: T[];
    total?: number;
    page?: number;
    limit?: number;
    totalPages?: number;
    hasNextPage?: boolean;
    hasPreviousPage?: boolean;
    nextCursor?: string | null;
    previousCursor?: string | null;
}
