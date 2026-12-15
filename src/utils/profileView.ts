import type { IconName } from "@/components/ui/IconButton";

// ─── Hero sizing (shared by the hero and the screen's scroll logic) ──────────

export const HERO_HEIGHT_RATIO = 0.52;
export const HERO_MAX_HEIGHT = 450;

export const getHeroHeight = (windowHeight: number): number =>
  Math.min(windowHeight * HERO_HEIGHT_RATIO, HERO_MAX_HEIGHT);

// ─── Types ───────────────────────────────────────────────────────────────────

export type ProfileRow = { icon: IconName; label: string; value: string };
export type ProfileNote = { label: string; value: string };

export type ProfileSectionData = {
  id: string;
  title: string;
  icon: IconName;
  rows: ProfileRow[];
  notes: ProfileNote[];
  /** Which update screen the pencil opens. */
  editTarget:
    | "basicInfo"
    | "physicalInfo"
    | "ReligionInfo"
    | "careerLocationInfo"
    | "FamilyInfo"
    | "profileDetailsInfo";
};

export type ProfileView = {
  fullName?: string;
  age?: number;
  gender?: string;
  phone?: string;
  email?: string;
  phoneVerified: boolean;
  emailVerified: boolean;
  completion: number;
  kycStatus?: string;
  /** e.g. "Chartered Accountant · Mumbai, Maharashtra" */
  headline?: string;
  /** Short chips shown on the hero. */
  pills: { icon: IconName; label: string }[];
  about?: string;
  interests: { icon: IconName; label: string }[];
  lifestyle: { icon: IconName; label: string }[];
  sections: ProfileSectionData[];
  photos: string[];
};

// ─── Safe readers ────────────────────────────────────────────────────────────

type Bag = Record<string, unknown>;

const isBag = (value: unknown): value is Bag =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const str = (value: unknown): string | undefined => {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed || undefined;
  }
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return undefined;
};

const num = (value: unknown): number | undefined => {
  const n =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim() !== ""
        ? Number(value)
        : NaN;
  return Number.isFinite(n) ? n : undefined;
};

const SECTION_KEYS = [
  "physicalInfo",
  "religiousInfo",
  "educationCareer",
  "locationInfo",
  "familyInfo",
  "personalInfo",
  "media",
  "settings",
] as const;

/**
 * Works with the raw API shape (`{ user, profile: { basicInfo, ... } }`),
 * with a flattened profile, or with a mix of both. Later layers win, and
 * empty values never overwrite real ones.
 */
function flatten(source: unknown): Bag {
  if (!isBag(source)) return {};

  const user = isBag(source.user) ? source.user : undefined;
  const profile = isBag(source.profile) ? source.profile : undefined;

  const layers: Bag[] = [];
  if (user) layers.push(user);
  for (const holder of [profile, source]) {
    if (!holder) continue;
    for (const key of SECTION_KEYS) {
      const section = holder[key];
      if (isBag(section)) layers.push(section);
    }
  }
  if (profile) layers.push(profile);
  layers.push(source);

  const out: Bag = {};
  for (const layer of layers) {
    for (const [key, value] of Object.entries(layer)) {
      if (value !== null && value !== undefined && value !== "") {
        out[key] = value;
      }
    }
  }
  return out;
}

const pick = (bag: Bag, ...keys: string[]): unknown => {
  for (const key of keys) {
    const value = bag[key];
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return undefined;
};

// ─── Formatters ──────────────────────────────────────────────────────────────

/** "UPPER_MIDDLE_CLASS" -> "Upper middle class". Mixed-case text is left alone. */
export function humanize(value?: string): string | undefined {
  if (!value) return undefined;
  const v = value.trim();
  if (!v) return undefined;
  if (/^[A-Z0-9_\- ]+$/.test(v)) {
    const words = v.toLowerCase().replace(/[_-]+/g, " ").trim();
    return (words.charAt(0).toUpperCase() + words.slice(1)).replace(
      /^Non /,
      "Non-",
    );
  }
  return v;
}

export function formatBloodGroup(value?: string): string | undefined {
  if (!value) return undefined;
  const match = value.trim().match(/^(AB|A|B|O)_(POSITIVE|NEGATIVE)$/i);
  if (match) {
    const group = match[1] ?? "";
    const sign = match[2]?.toUpperCase() === "POSITIVE" ? "+" : "\u2212";
    return `${group.toUpperCase()}${sign}`;
  }
  return humanize(value);
}

function formatHeight(value: unknown): string | undefined {
  const n = num(value);
  if (n === undefined) return str(value);
  if (n <= 9) return `${n} ft`;
  const totalInches = Math.round(n / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${Math.round(n)} cm (${feet}\u2032${inches}\u2033)`;
}

function formatIncome(value: unknown): string | undefined {
  const n = num(value);
  if (n === undefined) return str(value);
  if (n <= 0) return undefined;
  const trim = (x: number) => String(Math.round(x * 100) / 100);
  if (n >= 1e7) return `\u20B9${trim(n / 1e7)} Crore per year`;
  if (n >= 1e5) return `\u20B9${trim(n / 1e5)} Lakh per year`;
  return `\u20B9${n.toLocaleString("en-IN")} per year`;
}

/** Reads YYYY-MM-DD from the first 10 characters so time zones can't shift the day. */
function parseIsoDate(value?: string) {
  const match = value?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return undefined;
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
}

function ageFromDob(value?: string): number | undefined {
  const d = parseIsoDate(value);
  if (!d) return undefined;
  const today = new Date();
  let age = today.getFullYear() - d.year;
  const birthdayPassed =
    today.getMonth() + 1 > d.month ||
    (today.getMonth() + 1 === d.month && today.getDate() >= d.day);
  if (!birthdayPassed) age -= 1;
  return age >= 0 ? age : undefined;
}

const EMPLOYED_IN: Record<string, string> = {
  PRIVATE: "Private sector",
  GOVERNMENT: "Government",
  GOVT: "Government",
  PUBLIC: "Public sector",
  BUSINESS: "Business",
  SELF_EMPLOYED: "Self employed",
  NOT_WORKING: "Not working",
  STUDENT: "Student",
};

export function formatEmployedIn(value?: string): string | undefined {
  if (!value) return undefined;
  return EMPLOYED_IN[value.trim().toUpperCase()] ?? humanize(value);
}

const NEGATIVE = /^(never|no|none|non)/i;
const OCCASIONAL = /^(occasional|sometimes|social|rarely)/i;
const REGULAR = /^(regular|often|daily|frequent|yes)/i;

function habitLabel(
  raw: string | undefined,
  labels: {
    non: string;
    occasional: string;
    regular: string;
    fallback: string;
  },
): string | undefined {
  if (!raw) return undefined;
  if (NEGATIVE.test(raw)) return labels.non;
  if (OCCASIONAL.test(raw)) return labels.occasional;
  if (REGULAR.test(raw)) return labels.regular;
  return `${humanize(raw)} (${labels.fallback})`;
}

// ─── Interests ───────────────────────────────────────────────────────────────

const INTEREST_ICON_RULES: [RegExp, IconName][] = [
  [/photo|camera/i, "camera-outline"],
  [/shop/i, "bag-handle-outline"],
  [/karaoke|sing/i, "mic-outline"],
  [/yoga|meditat/i, "body-outline"],
  [/tennis/i, "tennisball-outline"],
  [/cook|bak|food|chef/i, "restaurant-outline"],
  [/run|jog|walk/i, "walk-outline"],
  [/swim/i, "water-outline"],
  [/trek|hik|track|camp/i, "trail-sign-outline"],
  [/travel|trip/i, "airplane-outline"],
  [/music|song|hindi/i, "musical-notes-outline"],
  [/game|gaming/i, "game-controller-outline"],
  [/art|paint|draw|sketch/i, "brush-outline"],
  [/read|book/i, "book-outline"],
  [/gym|fit|workout|lift/i, "barbell-outline"],
  [/danc/i, "musical-note-outline"],
  [/cricket|football|sport|badminton|basketball/i, "basketball-outline"],
  [/movie|film|cinema/i, "film-outline"],
  [/garden|plant/i, "leaf-outline"],
  [/extreme|adventure/i, "flash-outline"],
];

const iconForInterest = (label: string): IconName =>
  INTEREST_ICON_RULES.find(([pattern]) => pattern.test(label))?.[1] ??
  "heart-outline";

function collectInterests(flat: Bag): string[] {
  const labels: string[] = [];

  const interests = flat.interests;
  if (Array.isArray(interests)) {
    for (const item of interests) {
      const label = str(item);
      if (label) labels.push(label);
    }
  }

  const hobbies = str(flat.hobbies);
  if (hobbies) {
    for (const part of hobbies.split(/[,;|\n]+/)) {
      const label = part.trim();
      if (label) labels.push(label);
    }
  }

  const seen = new Set<string>();
  return labels
    .map((label) => label.charAt(0).toUpperCase() + label.slice(1))
    .filter((label) => {
      const key = label.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

// ─── Photos ──────────────────────────────────────────────────────────────────

const photoKey = (url: string | undefined): string => {
  const u = url || "";
  return u.split("?")[0] ?? u;
};

function collectPhotos(flat: Bag): string[] {
  const urls: string[] = [];
  const add = (value: unknown) => {
    const url = str(isBag(value) ? value.url : value);
    if (url && /^(https?:|file:)/.test(url)) urls.push(url);
  };

  add(flat.profilePhoto);
  add(flat.displayPicture);
  for (const key of ["gallery", "photos"]) {
    const list = flat[key];
    if (Array.isArray(list)) list.forEach(add);
  }
  return urls;
}

/** Combines photo lists and drops duplicates (signed URLs differ only by query string). */
export function mergePhotos(...lists: string[][]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const list of lists) {
    for (const url of list) {
      if (!url) continue;
      const key = photoKey(url);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(url);
    }
  }
  return out;
}

// ─── Builder ─────────────────────────────────────────────────────────────────

const row = (
  icon: IconName,
  label: string,
  value: string | undefined,
): ProfileRow | null => (value ? { icon, label, value } : null);

const compact = <T>(items: (T | null | undefined)[]): T[] =>
  items.filter((item): item is T => item !== null && item !== undefined);

export function buildProfileView(source: unknown): ProfileView {
  const flat = flatten(source);

  const fullName = str(pick(flat, "fullName", "name"));
  const dobRaw = str(pick(flat, "dateOfBirth"));
  const age = num(pick(flat, "age")) ?? ageFromDob(dobRaw);
  const genderRaw = humanize(str(pick(flat, "gender")));
  const gender = genderRaw
    ? genderRaw.charAt(0).toUpperCase() + genderRaw.slice(1)
    : undefined;
  const maritalStatus = humanize(str(pick(flat, "maritalStatus")));

  const heightRaw = pick(flat, "height");
  const heightNumber = num(heightRaw);
  const weight = num(pick(flat, "weight"));
  const bloodGroup = formatBloodGroup(str(pick(flat, "bloodGroup")));
  const healthInfo = str(pick(flat, "healthInfo"));

  const religion = str(pick(flat, "religion"));
  const caste = str(pick(flat, "caste"));
  const subCaste = str(pick(flat, "subCaste"));
  const gothra = str(pick(flat, "gothra"));
  const zodiac = str(pick(flat, "zodiac", "starSign"));
  const motherTongue = str(pick(flat, "motherTongue"));

  const education = str(pick(flat, "highestEducation", "education"));
  const college = str(pick(flat, "college"));
  const employedIn = formatEmployedIn(str(pick(flat, "employedIn")));
  const occupation = str(pick(flat, "occupation"));
  const organization = str(pick(flat, "organization"));
  const income = formatIncome(pick(flat, "annualIncome"));

  const country = str(pick(flat, "country"));
  const state = str(pick(flat, "state"));
  const city = str(pick(flat, "city"));
  const nativePlace = str(pick(flat, "nativePlace"));
  const livesIn = [city, state].filter(Boolean).join(", ") || undefined;

  const familyType = humanize(str(pick(flat, "familyType")));
  const familyStatus = humanize(str(pick(flat, "familyStatus")));
  const fatherName = str(pick(flat, "fatherName"));
  const fatherOccupation = str(pick(flat, "fatherOccupation"));
  const motherName = str(pick(flat, "motherName"));
  const motherOccupation = str(pick(flat, "motherOccupation"));
  const siblings = num(pick(flat, "numberOfSiblings"));
  const aboutFamily = str(pick(flat, "aboutFamily"));

  const diet = humanize(str(pick(flat, "diet")));
  const smoke = str(pick(flat, "smoke"));
  const drink = str(pick(flat, "drink"));
  const pets = str(pick(flat, "pets"));

  const allSections: ProfileSectionData[] = [
    {
      id: "physical",
      title: "Physical details",
      icon: "body-outline",
      editTarget: "physicalInfo",
      rows: compact([
        row("resize-outline", "Height", formatHeight(heightRaw)),
        row("barbell-outline", "Weight", weight ? `${weight} kg` : undefined),
        row("water-outline", "Blood group", bloodGroup),
        row("heart-outline", "Health", healthInfo),
      ]),
      notes: [],
    },
    {
      id: "religion",
      title: "Religion & community",
      icon: "sparkles-outline",
      editTarget: "ReligionInfo",
      rows: compact([
        row("sparkles-outline", "Religion", religion),
        row("people-outline", "Caste", caste),
        row("people-circle-outline", "Sub caste", subCaste),
        row("flower-outline", "Gothra", gothra),
        row("star-outline", "Zodiac", zodiac),
        row("language-outline", "Mother tongue", motherTongue),
      ]),
      notes: [],
    },
    {
      id: "career",
      title: "Education & career",
      icon: "school-outline",
      editTarget: "careerLocationInfo",
      rows: compact([
        row("school-outline", "Highest education", education),
        row("library-outline", "College", college),
        row("business-outline", "Employed in", employedIn),
        row("briefcase-outline", "Occupation", occupation),
        row("business-outline", "Organization", organization),
        row("cash-outline", "Annual income", income),
      ]),
      notes: [],
    },
    {
      id: "location",
      title: "Location",
      icon: "location-outline",
      editTarget: "careerLocationInfo",
      rows: compact([
        row("location-outline", "Lives in", livesIn),
        row("globe-outline", "Country", country),
        row("home-outline", "Native place", nativePlace),
      ]),
      notes: [],
    },
    {
      id: "family",
      title: "Family",
      icon: "people-outline",
      editTarget: "FamilyInfo",
      rows: compact([
        row("home-outline", "Family type", familyType),
        row("ribbon-outline", "Family status", familyStatus),
        row("man-outline", "Father", fatherName),
        row("briefcase-outline", "Father's occupation", fatherOccupation),
        row("woman-outline", "Mother", motherName),
        row("briefcase-outline", "Father's occupation", motherOccupation),
        row(
          "people-outline",
          "Siblings",
          siblings !== undefined ? String(siblings) : undefined,
        ),
      ]),
      notes: aboutFamily ? [{ label: "About family", value: aboutFamily }] : [],
    },
  ];
  const sections = allSections.filter(
    (section) => section.rows.length > 0 || section.notes.length > 0,
  );

  const lifestyle = compact<{ icon: IconName; label: string }>([
    diet ? { icon: "restaurant-outline", label: `${diet} diet` } : null,
    smoke
      ? {
          icon: "ban-outline",
          label:
            habitLabel(smoke, {
              non: "Non-smoker",
              occasional: "Occasional smoker",
              regular: "Regular smoker",
              fallback: "smoking",
            }) ?? "",
        }
      : null,
    drink
      ? {
          icon: "wine-outline",
          label:
            habitLabel(drink, {
              non: "Non-drinker",
              occasional: "Occasional drinker",
              regular: "Regular drinker",
              fallback: "drinking",
            }) ?? "",
        }
      : null,
    pets ? { icon: "paw-outline", label: pets } : null,
  ]);

  const headlineParts = [occupation ?? education, livesIn].filter(Boolean);

  const pills = compact<{ icon: IconName; label: string }>([
    maritalStatus ? { icon: "diamond-outline", label: maritalStatus } : null,
    heightNumber !== undefined && heightNumber > 9
      ? { icon: "resize-outline", label: `${Math.round(heightNumber)} cm` }
      : null,
    religion ? { icon: "sparkles-outline", label: religion } : null,
  ]);

  return {
    fullName,
    age,
    gender,
    phone: str(pick(flat, "phoneNumber", "phone")),
    email: str(pick(flat, "email")),
    phoneVerified: pick(flat, "phoneVerified") === true,
    emailVerified: pick(flat, "emailVerified") === true,
    completion: Math.round(
      num(pick(flat, "profileCompletion", "completeness")) ?? 0,
    ),
    kycStatus: str(pick(flat, "kycStatus")),
    headline: headlineParts.length ? headlineParts.join(" \u00B7 ") : undefined,
    pills,
    about: str(pick(flat, "aboutMe", "about", "bio")),
    interests: collectInterests(flat).map((label) => ({
      icon: iconForInterest(label),
      label,
    })),
    lifestyle: lifestyle.filter((item) => item.label),
    sections,
    photos: collectPhotos(flat),
  };
}
