import type { ProfileSummary } from "@/api/profile/api/profile.type";
import { humanize } from "@/utils/profileView";

/** What a list shows about a person. Missing facts are left out. */
export function personLines(profile: ProfileSummary) {
  const { name, age, occupation, city, state, religion } = profile;
  const place = [...new Set([city, state])].filter(Boolean).join(", ");
  return {
    title: age ? `${name}, ${age}` : name,
    /** Kept apart from the name, so a long name cannot push it off the row. */
    ageText: age ? `, ${age}` : "",
    work: humanize(occupation),
    place: place || humanize(religion),
  };
}
