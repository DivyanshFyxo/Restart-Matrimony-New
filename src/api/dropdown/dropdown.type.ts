import type { ChoiceOption } from '@/schemas/editProfile';

export type DropdownKey = string;

export type DropdownOption = ChoiceOption;

export type RawDropdownOption =
  | string
  | {
      /** Location rows (state, city, pincode) are identified by id. */
      id?: string;
      pincode?: string;
      label?: string;
      name?: string;
      value?: string | number | null;
      icon?: string;
      description?: string;
    };

/** `state` and `city` rows, sent and compared by id. */
export type StateRow = { id: string; name: string };
export type CityRow = StateRow & { state: StateRow };
export type PincodeRow = { id: string; pincode: string; city: StateRow };

export type DropdownPayload =
  | RawDropdownOption[]
  | { values: RawDropdownOption[] }
  | { options: RawDropdownOption[] }
  | { items: RawDropdownOption[] };
