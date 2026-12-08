import { useDropdowns } from '@/api/dropdown/useDropdown';
import type { ChoiceOption } from '@/schemas/editProfile';

const DROPDOWN_ALIASES: Record<string, string> = {
  'marital-statuses': 'marital_status',
  education: 'highest_education',
  'employment-types': 'employed_in',
  'annual-incomes': 'annual_income',
  cities: 'city',
  states: 'state',
  professions: 'occupation',
  religions: 'religion',
  interests: 'interests',
  hobbies: 'interests',
  languages: 'mother_tongue',
  'star-signs': 'zodiac',
};

/** Profile forms share one cached request for the dropdown values in the API collection. */
export function useSystemArtifact(key: string | undefined): ChoiceOption[] {
  // The endpoint returns the complete catalog when keys are omitted. Keeping
  // this as one shared query also avoids a separate request for each field.
  const query = useDropdowns();
  const dropdownKey = key ? DROPDOWN_ALIASES[key] ?? key : '';
  return dropdownKey ? query.data?.[dropdownKey] ?? [] : [];
}
