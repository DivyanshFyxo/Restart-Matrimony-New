/**
 * Remove trailing slashes from URLs.
 *
 * Example:
 * https://example.com/
 * becomes:
 * https://example.com
 */

export const normalizeUrl = (url: string): string => url.replace(/\/+$/, '');

