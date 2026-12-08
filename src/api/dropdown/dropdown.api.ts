import { extractApiData } from '@/api/client/apiResponse';
import { apiClient } from '@/api/client/client';
import { API_ENDPOINTS } from '@/api/client/endpoints';
import type { ChoiceOption } from '@/schemas/editProfile';

import type { DropdownKey, DropdownPayload, RawDropdownOption } from './dropdown.type';

function normalizeOption(raw: RawDropdownOption): ChoiceOption | null {
    if (typeof raw === 'string') {
        const label = raw.trim();
        return label ? { label, value: label } : null;
    }

    const rawValue = raw.value == null ? '' : String(raw.value);
    const label = raw.label?.trim() || raw.name?.trim() || rawValue.trim();
    if (!label) return null;

    const value = rawValue.trim() || label;

    return {
        label,
        value,
        ...(raw.icon ? { icon: raw.icon } : {}),
        ...(raw.description ? { description: raw.description } : {}),
    };
}

function normalizePayload(payload: DropdownPayload): ChoiceOption[] {
    const list: RawDropdownOption[] = Array.isArray(payload)
        ? payload
        : 'values' in payload
            ? payload.values
            : 'options' in payload
                ? payload.options
                : 'items' in payload
                    ? payload.items
                    : [];

    if (list.length > 0 || Array.isArray(payload) || 'values' in payload || 'options' in payload || 'items' in payload) {
        return list
            .map(normalizeOption)
            .filter((option): option is ChoiceOption => option !== null);
    }

    // Grouped map shape: { "Goa": ["Panaji", "Margao"], ... }
    if (payload && typeof payload === 'object') {
        const options: ChoiceOption[] = [];
        for (const [group, value] of Object.entries(payload as Record<string, unknown>)) {
            if (Array.isArray(value)) {
                for (const item of value) {
                    const normalized = normalizeOption(item as RawDropdownOption);
                    if (normalized) {
                        options.push({
                            ...normalized,
                            description: normalized.description ?? group,
                        });
                    }
                }
                continue;
            }

            // Also support { "Goa": { values: [...] } } or nested shapes
            if (value && typeof value === 'object') {
                const nested = normalizePayload(value as DropdownPayload);
                for (const option of nested) {
                    options.push({ ...option, description: option.description ?? group });
                }
            }
        }
        if (options.length > 0) return options;
    }

    return [];
}

export async function fetchDropdowns(
    keys?: string[],
): Promise<Record<string, ChoiceOption[]>> {
    const { data } = await apiClient.get(API_ENDPOINTS.DROPDOWNS.BASE, {
        params: keys?.length ? { keys: keys.join(',') } : undefined,
    });
    const payload = extractApiData<Record<string, unknown>>(data);

    if (!payload || typeof payload !== 'object') return {};

    // API shape: { access: "full", dropdowns: { gender: [...], ... } }
    const source =
        'dropdowns' in payload && payload.dropdowns && typeof payload.dropdowns === 'object' && !Array.isArray(payload.dropdowns)
            ? (payload.dropdowns as Record<string, DropdownPayload>)
            : (payload as Record<string, DropdownPayload>);

    // If a single dropdown payload/array was returned directly, it can't be mapped by key here.
    if (Array.isArray(source) || 'values' in source || 'options' in source || 'items' in source) {
        return {};
    }

    return Object.fromEntries(
        Object.entries(source).map(([key, value]) => [key, normalizePayload(value as DropdownPayload)]),
    );
}

export async function fetchDropdownOptions(key: DropdownKey): Promise<ChoiceOption[]> {
    const result = await fetchDropdowns([key]);
    return result[key] ?? [];
}

export async function fetchDropdownGroup(
    key: DropdownKey,
): Promise<Record<string, ChoiceOption[]>> {
    const { data } = await apiClient.get(API_ENDPOINTS.DROPDOWNS.BASE, {
        params: { keys: key },
    });
    const payload = extractApiData<Record<string, unknown>>(data);
    if (!payload || typeof payload !== 'object') return {};

    const source =
        'dropdowns' in payload && payload.dropdowns && typeof payload.dropdowns === 'object' && !Array.isArray(payload.dropdowns)
            ? (payload.dropdowns as Record<string, unknown>)
            : (payload as Record<string, unknown>);

    const value = source[key];
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    if ('values' in (value as object) || 'options' in (value as object) || 'items' in (value as object)) return {};

    const result: Record<string, ChoiceOption[]> = {};
    for (const [group, items] of Object.entries(value as Record<string, unknown>)) {
        if (Array.isArray(items)) {
            result[group] = normalizePayload(items as DropdownPayload);
        } else if (items && typeof items === 'object') {
            result[group] = normalizePayload(items as DropdownPayload);
        }
    }
    return result;
}
