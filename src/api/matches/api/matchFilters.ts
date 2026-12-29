export type MatchFilters = {
  ageMin?: number;
  ageMax?: number;
  heightMin?: number;
  heightMax?: number;
  incomeMin?: number;
  incomeMax?: number;
  maritalStatus?: string[];
  religion?: string[];
  occupation?: string[];
  caste?: string;
  stateId?: string;
  cityId?: string;
  education?: string;
  employedIn?: string;
  diet?: string;
  smoke?: string;
  drink?: string;
};

export type MatchFilterName =
  | "age"
  | "height"
  | "maritalStatus"
  | "location"
  | "religion"
  | "caste"
  | "education"
  | "occupation"
  | "employedIn"
  | "income"
  | "diet"
  | "smoke"
  | "drink";

const ENABLED_FILTERS: readonly MatchFilterName[] = [
  "maritalStatus",
  "religion",
  "occupation",
];

export function isFilterEnabled(name: MatchFilterName): boolean {
  return ENABLED_FILTERS.includes(name);
}

function filterName(key: string): MatchFilterName {
  if (key === "stateId" || key === "cityId") return "location";
  return key.replace(/(Min|Max)$/, "") as MatchFilterName;
}

export const NO_MATCH_FILTERS: MatchFilters = {};

export function matchFilterParams(
  filters: MatchFilters,
): Record<string, string | number> {
  const params: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(filters)) {
    if (!isFilterEnabled(filterName(key))) continue;
    if (Array.isArray(value)) {
      if (value.length > 0) params[key] = value.join(",");
    } else if (value !== undefined && value !== "") {
      params[key] = value;
    }
  }
  return params;
}

export function countMatchFilters(filters: MatchFilters): number {
  return new Set(Object.keys(matchFilterParams(filters)).map(filterName)).size;
}
