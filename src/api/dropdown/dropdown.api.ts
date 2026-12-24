import { extractApiData } from '@/api/client/apiResponse';
import { apiClient } from '@/api/client/client';
import { API_ENDPOINTS } from '@/api/client/endpoints';
import type { ChoiceOption } from '@/schemas/editProfile';

import type { CityRow, DropdownKey, DropdownPayload, PincodeRow, RawDropdownOption, StateRow } from './dropdown.type';

function normalizeOption(raw: RawDropdownOption): ChoiceOption | null {
    if (typeof raw === 'string') {
        const label = raw.trim();
        return label ? { label, value: label } : null;
    }

    const rawValue = raw.value == null ? (raw.id ?? '') : String(raw.value);
    const label = raw.label?.trim() || raw.name?.trim() || raw.pincode?.trim() || rawValue.trim();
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

async function fetchRawLists(keys: string[], timeout?: number): Promise<Record<string, unknown>> {
    const { data } = await apiClient.get(API_ENDPOINTS.DROPDOWNS.BASE, {
        params: { keys: keys.join(',') },
        ...(timeout ? { timeout } : {}),
    });
    const payload = extractApiData<{ dropdowns?: Record<string, unknown> }>(data);
    return payload?.dropdowns ?? {};
}

export type StatesAndCities = {
    states: ChoiceOption[];
    citiesByState: Record<string, ChoiceOption[]>;
    /** City rows by city id, to find the state a city is in. */
    cityById: Record<string, CityRow>;
};

/** States, and cities grouped by state id. Every option value is the row id. */
export async function fetchStatesAndCities(): Promise<StatesAndCities> {
    const lists = await fetchRawLists(['state', 'city']);
    const states = Array.isArray(lists.state) ? (lists.state as StateRow[]) : [];
    const cities = Array.isArray(lists.city) ? (lists.city as CityRow[]) : [];

    const citiesByState: Record<string, ChoiceOption[]> = {};
    const cityById: Record<string, CityRow> = {};
    for (const city of cities) {
        if (!city?.id || !city.state?.id) continue;
        (citiesByState[city.state.id] ??= []).push({ label: city.name, value: city.id });
        cityById[city.id] = city;
    }
    return {
        states: states.map((state) => ({ label: state.name, value: state.id })),
        citiesByState,
        cityById,
    };
}

/** The pincode list is about 2 MB, so it gets longer than the default timeout. */
const PINCODE_TIMEOUT_MS = 60_000;

/** All pincode rows (about 20,000) by pincode. One pincode can cover several cities. */
export async function fetchPincodes(): Promise<Record<string, { id: string; cityId: string }[]>> {
    const lists = await fetchRawLists(['pincode'], PINCODE_TIMEOUT_MS);
    const rows = Array.isArray(lists.pincode) ? (lists.pincode as PincodeRow[]) : [];

    const byPincode: Record<string, { id: string; cityId: string }[]> = {};
    for (const row of rows) {
        if (row?.id && row.city?.id) (byPincode[row.pincode] ??= []).push({ id: row.id, cityId: row.city.id });
    }
    return byPincode;
}
