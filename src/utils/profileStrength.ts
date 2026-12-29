import type { MyProfileResponse } from "@/api/profile/api/profile.type";
import type { AppIconName } from "@/components/ui/AppIcon";

/** The groups a profile is edited in, in the order the steps are shown. */
export type ProfileSectionId =
  | "basic"
  | "religion"
  | "career"
  | "family"
  | "lifestyle"
  | "photos";

export type ProfileSectionInfo = {
  id: ProfileSectionId;
  title: string;
  /** One word, for the step rail. */
  shortTitle: string;
  description: string;
  icon: AppIconName;
};

export const PROFILE_SECTIONS: readonly ProfileSectionInfo[] = [
  {
    id: "basic",
    title: "Basic info",
    shortTitle: "Basic",
    description: "Your photo, name, contact details and where you live.",
    icon: "id-card",
  },
  {
    id: "religion",
    title: "Personal & faith",
    shortTitle: "Personal",
    description: "Height, health, religion and community.",
    icon: "faith",
  },
  {
    id: "career",
    title: "Education & career",
    shortTitle: "Career",
    description: "What you studied and what you do.",
    icon: "education",
  },
  {
    id: "family",
    title: "Family",
    shortTitle: "Family",
    description: "The home and people you come from.",
    icon: "family",
  },
  {
    id: "lifestyle",
    title: "About & lifestyle",
    shortTitle: "About",
    description: "Your story, habits and interests.",
    icon: "lifestyle",
  },
  {
    id: "photos",
    title: "Photos",
    shortTitle: "Photos",
    description: "Your main photo and gallery.",
    icon: "photos",
  },
];

type StrengthCheck = {
  /** Completes the sentence "Add …". */
  label: string;
  /** Points this check is worth. All checks add up to 100. */
  weight: number;
  /** 0–1 completion (partial credit, e.g. 2 of 3 photos). */
  progress: number;
};

export type SectionStrength = ProfileSectionInfo & {
  /** 0–100 within this section. */
  percent: number;
  complete: boolean;
  /** Unfinished items, most valuable first. */
  missing: string[];
};

export type ProfileStrength = {
  /** 0–100, from the fields that are actually filled in. */
  percent: number;
  sections: SectionStrength[];
  /** First unfinished section, or null when everything is done. */
  next: SectionStrength | null;
};

/** Below this strength, an empty Discover asks to complete the profile first. */
export const MIN_DISCOVER_STRENGTH = 80;

const PHOTO_GOAL = 3;
const INTEREST_GOAL = 3;
const BIO_GOAL = 30;

const flag = (value: unknown): number => {
  if (value == null) return 0;
  if (typeof value === "string") return value.trim() ? 1 : 0;
  return 1;
};

function getChecks(
  p: Partial<MyProfileResponse>,
): Record<ProfileSectionId, StrengthCheck[]> {
  const bioLength = p.aboutMe?.trim().length ?? 0;
  // These answers have no caste to add.
  const casteApplies = !/^(no religion|other)$/i.test(p.religion ?? "");

  return {
    basic: [
      { label: "profile photo", weight: 8, progress: flag(p.profilePhoto) },
      { label: "city", weight: 5, progress: (flag(p.state) + flag(p.city)) / 2 },
      { label: "date of birth", weight: 4, progress: flag(p.dateOfBirth) },
      { label: "marital status", weight: 4, progress: flag(p.maritalStatus) },
      { label: "name", weight: 3, progress: flag(p.fullName ?? p.name) },
      { label: "gender", weight: 3, progress: flag(p.gender) },
      { label: "email", weight: 3, progress: flag(p.email) },
    ],
    religion: [
      { label: "religion", weight: 5, progress: flag(p.religion) },
      { label: "height", weight: 4, progress: flag(p.heightCm ?? p.height) },
      { label: "caste", weight: 3, progress: casteApplies ? flag(p.caste) : 1 },
      { label: "zodiac sign", weight: 2, progress: flag(p.zodiac) },
      { label: "blood group", weight: 1, progress: flag(p.bloodGroup) },
    ],
    career: [
      { label: "education", weight: 6, progress: flag(p.highestEducation) },
      { label: "occupation", weight: 6, progress: flag(p.occupation) },
      { label: "employment type", weight: 4, progress: flag(p.employedIn) },
      { label: "college", weight: 2, progress: flag(p.college) },
    ],
    family: [
      { label: "family type", weight: 3, progress: flag(p.familyType) },
      { label: "family description", weight: 3, progress: flag(p.aboutFamily) },
      { label: "family status", weight: 2, progress: flag(p.familyStatus) },
      { label: "siblings", weight: 2, progress: flag(p.numberOfSiblings) },
    ],
    lifestyle: [
      { label: "bio", weight: 6, progress: Math.min(bioLength / BIO_GOAL, 1) },
      {
        label: `${INTEREST_GOAL} interests`,
        weight: 5,
        progress: Math.min((p.interests?.length ?? 0) / INTEREST_GOAL, 1),
      },
      { label: "diet", weight: 2, progress: flag(p.diet) },
      { label: "smoking habit", weight: 2, progress: flag(p.smoke) },
      { label: "drinking habit", weight: 2, progress: flag(p.drink) },
    ],
    photos: [
      {
        label: `${PHOTO_GOAL} photos`,
        weight: 10,
        progress: Math.min((p.photos?.length ?? 0) / PHOTO_GOAL, 1),
      },
    ],
  };
}

const sum = (checks: StrengthCheck[], points: (check: StrengthCheck) => number) =>
  checks.reduce((total, check) => total + points(check), 0);

const earned = (check: StrengthCheck) => check.weight * check.progress;

export function computeProfileStrength(
  profile: Partial<MyProfileResponse> | undefined | null,
): ProfileStrength {
  const checks = getChecks(profile ?? {});

  const sections = PROFILE_SECTIONS.map((info): SectionStrength => {
    const own = checks[info.id];
    const open = own
      .filter((check) => check.progress < 1)
      .sort((a, b) => b.weight - earned(b) - (a.weight - earned(a)));
    return {
      ...info,
      percent: Math.round((sum(own, earned) / sum(own, (c) => c.weight)) * 100),
      complete: open.length === 0,
      missing: open.map((check) => check.label),
    };
  });

  const total = sum(Object.values(checks).flat(), earned);
  const next = sections.find((section) => !section.complete) ?? null;

  return {
    // Never round up to 100 while something is still missing.
    percent: next ? Math.min(99, Math.round(total)) : 100,
    sections,
    next,
  };
}

/** "Add email, city +2 more", or a done message. */
export function sectionHint(section: SectionStrength): string {
  if (section.complete) return "All done";
  const shown = section.missing.slice(0, 2).join(", ");
  const extra = section.missing.length - 2;
  return `Add ${shown}${extra > 0 ? ` +${extra} more` : ""}`;
}
