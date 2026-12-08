import type { ChoiceOption } from '@/schemas/editProfile';

export type DropdownKey = string;

export type DropdownOption = ChoiceOption;

export type RawDropdownOption =
  | string
  | {
      label?: string;
      name?: string;
      value?: string | number | null;
      icon?: string;
      description?: string;
    };

export type DropdownPayload =
  | RawDropdownOption[]
  | { values: RawDropdownOption[] }
  | { options: RawDropdownOption[] }
  | { items: RawDropdownOption[] };
