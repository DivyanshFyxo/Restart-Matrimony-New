

export type EditProfileValue = string | string[];
export type EditProfileDraft = Record<string, EditProfileValue>;
export type EditProfileErrors = Record<string, string>;

export type ChoiceOption = {
  label: string;
  value: string;
  icon?: string;
  description?: string;
};

export const MAX_GALLERY_PHOTOS = 6;
