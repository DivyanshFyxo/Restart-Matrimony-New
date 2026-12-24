import type {
  MyProfileResponse,
  UpdateProfilePayload,
} from "@/api/profile/api/profile.type";
import { ageOn, MIN_AGE, parseDob } from "@/utils/date";
import type { ProfileSectionId } from "@/utils/profileStrength";

/** Every editable profile field, held as text while editing. */
export type ProfileFormValues = {
  fullName: string;
  email: string;
  dateOfBirth: string;
  gender: string;
  maritalStatus: string;
  profileCreatedBy: string;
  privacy: string;
  country: string;
  stateId: string;
  cityId: string;
  /** The digits as typed; `pincodeId` is set once they match a known pincode. */
  pincode: string;
  pincodeId: string;
  nativePlace: string;

  height: string;
  weight: string;
  bloodGroup: string;
  healthInfo: string;
  religion: string;
  caste: string;
  subCaste: string;
  gothra: string;
  zodiac: string;

  highestEducation: string;
  college: string;
  employedIn: string;
  occupation: string;
  organization: string;
  annualIncome: string;

  familyType: string;
  familyStatus: string;
  fatherName: string;
  motherOccupation: string;
  numberOfSiblings: string;
  aboutFamily: string;

  aboutMe: string;
  /** Comma separated, like `hobbies` in the API. */
  interests: string;
  diet: string;
  smoke: string;
  drink: string;
};

export type ProfileField = keyof ProfileFormValues;
export type ProfileFormErrors = Partial<Record<ProfileField, string>>;

/** Sections that are plain forms. Photos has its own upload flow. */
export type FormSectionId = Exclude<ProfileSectionId, "photos">;

/** Fields of each form card. A profile section is made of one or more cards. */
export const GROUP_FIELDS = {
  about: ["fullName", "dateOfBirth", "gender", "maritalStatus"],
  contact: ["email"],
  location: [
    "country",
    "stateId",
    "cityId",
    "pincode",
    "pincodeId",
    "nativePlace",
  ],
  settings: ["profileCreatedBy", "privacy"],
  physical: ["height", "weight", "bloodGroup", "healthInfo"],
  faith: ["religion", "caste", "subCaste", "gothra", "zodiac"],
  education: ["highestEducation", "college"],
  work: ["employedIn", "occupation", "organization", "annualIncome"],
  familyBackground: ["familyType", "familyStatus"],
  familyMembers: [
    "fatherName",
    "motherOccupation",
    "numberOfSiblings",
    "aboutFamily",
  ],
  story: ["aboutMe"],
  habits: ["diet", "smoke", "drink"],
  interests: ["interests"],
} as const satisfies Record<string, readonly ProfileField[]>;

export type FormGroupId = keyof typeof GROUP_FIELDS;

/** Cards shown in each step of the edit-profile flow, in order. */
export const SECTION_GROUPS: Record<FormSectionId, readonly FormGroupId[]> = {
  basic: ["about", "contact", "location", "settings"],
  religion: ["physical", "faith"],
  career: ["education", "work"],
  family: ["familyBackground", "familyMembers"],
  lifestyle: ["story", "habits", "interests"],
};

export const ABOUT_MAX_LENGTH = 600;
/** `annual_income` option without a numeric value; saved as null. */
const INCOME_NOT_DISCLOSED = "Prefer not to say";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const EMPTY_PROFILE_FORM = Object.fromEntries(
  Object.values(GROUP_FIELDS)
    .flat()
    .map((field) => [field, ""]),
) as ProfileFormValues;

export const splitList = (value: string): string[] =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

/** ISO date from the API -> DD/MM/YYYY for DateField. */
function toDisplayDob(value?: string): string {
  const iso = value?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return iso ? `${iso[3]}/${iso[2]}/${iso[1]}` : (value ?? "");
}

const text = (value: string | number | null | undefined): string =>
  value == null ? "" : String(value);

export function toFormValues(profile: MyProfileResponse): ProfileFormValues {
  return {
    fullName: text(profile.fullName ?? profile.name),
    email: text(profile.email),
    dateOfBirth: toDisplayDob(profile.dateOfBirth),
    gender: text(profile.gender),
    maritalStatus: text(profile.maritalStatus),
    profileCreatedBy: text(profile.profileCreatedBy),
    privacy: text(profile.privacy),
    country: text(profile.country),
    stateId: text(profile.stateId),
    cityId: text(profile.cityId),
    pincode: profile.pincodeId ? text(profile.pincode) : "",
    pincodeId: text(profile.pincodeId),
    nativePlace: text(profile.nativePlace),

    height: text(profile.heightCm),
    weight: text(profile.weight),
    bloodGroup: text(profile.bloodGroup),
    healthInfo: text(profile.healthInfo),
    religion: text(profile.religion),
    caste: text(profile.caste),
    subCaste: text(profile.subCaste),
    gothra: text(profile.gothra),
    zodiac: text(profile.zodiac),

    highestEducation: text(profile.highestEducation),
    college: text(profile.college),
    employedIn: text(profile.employedIn),
    occupation: text(profile.occupation),
    organization: text(profile.organization),
    annualIncome: text(profile.annualIncomeAmount),

    familyType: text(profile.familyType),
    familyStatus: text(profile.familyStatus),
    fatherName: text(profile.fatherName),
    motherOccupation: text(profile.motherOccupation),
    numberOfSiblings: text(profile.numberOfSiblings),
    aboutFamily: text(profile.aboutFamily),

    aboutMe: text(profile.aboutMe),
    interests: (profile.interests ?? []).join(", "),
    diet: text(profile.diet),
    smoke: text(profile.smoke),
    drink: text(profile.drink),
  };
}

/** API payload for `fields` only. Empty values are left out. */
export function toPayload(
  form: ProfileFormValues,
  fields: readonly ProfileField[],
): UpdateProfilePayload {
  const payload: Record<string, unknown> = {};

  for (const field of fields) {
    // Only the matching id is sent.
    if (field === "pincode") continue;
    const value = form[field].trim();

    // The pincode is the only location part the API lets users remove.
    if (field === "pincodeId") {
      payload.pincodeId = value || null;
      continue;
    }
    if (!value) continue;

    switch (field) {
      case "fullName": {
        const [firstName, ...rest] = value.split(/\s+/);
        payload.fullName = value;
        payload.firstName = firstName;
        if (rest.length > 0) payload.lastName = rest.join(" ");
        break;
      }
      case "interests":
        payload.interests = splitList(value);
        break;
      case "annualIncome":
        payload.annualIncome =
          value === INCOME_NOT_DISCLOSED ? null : Number(value);
        break;
      case "height":
      case "weight":
      case "numberOfSiblings":
        payload[field] = Number(value);
        break;
      default:
        payload[field] = value;
    }
  }

  return payload as UpdateProfilePayload;
}

const between = (value: string, min: number, max: number) => {
  const number = Number(value);
  return Number.isFinite(number) && number >= min && number <= max;
};

const VALIDATORS: Partial<
  Record<
    ProfileField,
    (value: string, form: ProfileFormValues) => string | undefined
  >
> = {
  fullName: (v) => (v.length < 2 ? "Enter your full name" : undefined),
  dateOfBirth: (v) => {
    if (!v) return "Date of birth is required";
    const date = parseDob(v);
    if (!date) return "Enter a valid date of birth";
    return ageOn(date) < MIN_AGE
      ? `You must be at least ${MIN_AGE} years old`
      : undefined;
  },
  gender: (v) => (v ? undefined : "Gender is required"),
  // The API treats a profile as created once gender and marital status are set.
  maritalStatus: (v) => (v ? undefined : "Marital status is required"),
  email: (v) =>
    v && !EMAIL_PATTERN.test(v) ? "Enter a valid email address" : undefined,
  pincode: (v, form) => {
    if (!v || form.pincodeId) return undefined;
    return v.length < 6
      ? "Enter all 6 digits, or clear the pincode"
      : "Match this pincode to a city, or clear it";
  },
  weight: (v) =>
    v && !between(v, 20, 300) ? "Enter a weight between 20 and 300 kg" : undefined,
  numberOfSiblings: (v) =>
    v && !between(v, 0, 30) ? "Enter a number up to 30" : undefined,
};

export function validateFields(
  form: ProfileFormValues,
  fields: readonly ProfileField[],
): ProfileFormErrors {
  const errors: ProfileFormErrors = {};
  for (const field of fields) {
    const error = VALIDATORS[field]?.(form[field].trim(), form);
    if (error) errors[field] = error;
  }
  return errors;
}
