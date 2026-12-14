import { useQuery } from '@tanstack/react-query';
import type { ChoiceOption } from '@/schemas/editProfile';

import { fetchDropdownGroup, fetchDropdowns } from './dropdown.api';

export const dropdownKeys = {
    all: ['dropdowns'] as const,
    list: () => [...dropdownKeys.all, 'list'] as const,
    byKey: (key: string) => [...dropdownKeys.all, 'by-key', key] as const,
};

export function useDropdownOptions<const T extends readonly string[]>(keys: T): Record<T[number], ChoiceOption[]>;
export function useDropdownOptions(key: string | undefined): ChoiceOption[];
export function useDropdownOptions(
    keyOrKeys: string | string[] | undefined,
): ChoiceOption[] | Record<string, ChoiceOption[]> {
    const isArrayInput = Array.isArray(keyOrKeys);
    const keys = isArrayInput ? keyOrKeys : keyOrKeys ? [keyOrKeys] : [];
    const queryKey = keys.join(',');

    const query = useQuery({
        queryKey: dropdownKeys.byKey(queryKey),
        queryFn: () => fetchDropdowns(keys),
        enabled: keys.length > 0,
        staleTime: 1000 * 60 * 60,
        retry: 1,
    });

    if (isArrayInput) {
        return Object.fromEntries(
            keys.map((key) => [key, query.data?.[key] ?? []]),
        ) as Record<string, ChoiceOption[]>;
    }

    const key = keys[0];

    if (!key) return [];
    return query.data?.[key] ?? [];
}

/**
 * Fetch dropdown groups (optionally filtered by keys).
 */
export function useDropdowns(keys?: string[]) {
    return useQuery({
        queryKey: keys?.length ? [...dropdownKeys.list(), keys.join(',')] : dropdownKeys.list(),
        queryFn: () => fetchDropdowns(keys),
        staleTime: 1000 * 60 * 60,
        retry: 1,
    });
}

/**
 * Fetch a grouped dropdown (e.g. state -> cities).
 * Returns: { "Goa": [{label:"Panaji", value:"Panaji"}], ... }
 */
export function useDropdownGroup(key: string | undefined): Record<string, ChoiceOption[]> {
    const query = useQuery({
        queryKey: [...dropdownKeys.byKey(key ?? ''), 'group'],
        queryFn: () => fetchDropdownGroup(key!),
        enabled: Boolean(key),
        staleTime: 1000 * 60 * 60,
        retry: 1,
    });

    return query.data ?? {};
}
