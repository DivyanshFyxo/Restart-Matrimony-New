import type { AppIconName } from "@/components/ui/AppIcon";

export type DimensionMeta = {
  label: string;
  icon: AppIconName;
  /** What the area covers, for your own score. */
  about?: string;
};

const DIMENSIONS: Record<string, DimensionMeta> = {
  emotional_compatibility: { label: "Emotional connection", icon: "heart", about: "How you share feelings, and how close you like to be emotionally." },
  life_stage_alignment: { label: "Life stage", icon: "signpost", about: "Where you are in life now: work, family and how settled you feel." },
  communication_compatibility: { label: "Communication", icon: "chat", about: "How easily you say what you need, and hear what the other person needs." },
  value_system_alignment: { label: "Values", icon: "values", about: "What matters most to you, and what you would not give up." },
  future_vision_compatibility: { label: "Future plans", icon: "horizon", about: "What you want the next years to look like." },
  physical_intimacy_compatibility: { label: "Closeness", icon: "closeness", about: "How you feel about affection and physical closeness." },
  emotional_readiness: { label: "Emotional", icon: "heart", about: "How settled you feel after what came before, and how much room there is for someone new." },
  trust_readiness: { label: "Trust", icon: "trust", about: "How comfortable you are relying on someone again." },
  communication: { label: "Communication", icon: "chat", about: "How easily you say what you need, and hear what the other person needs." },
  self_awareness: { label: "Self-awareness", icon: "mirror", about: "How well you know your own patterns, needs and limits." },
  conflict_resolution: { label: "Handling conflict", icon: "resolve", about: "How you handle disagreements, and how you find your way back afterwards." },
  vulnerability: { label: "Openness", icon: "sprout", about: "How open you are about your feelings, including the difficult ones." },
  commitment_readiness: { label: "Commitment", icon: "rings", about: "How ready you feel to build something lasting." },
  social_readiness: { label: "Social life", icon: "people", about: "How ready you are to meet people and bring someone into your circle." },
};

/** Display name and icon for an API dimension key, also for unknown ones. */
export function dimensionMeta(key: string): DimensionMeta {
  const known = Object.prototype.hasOwnProperty.call(DIMENSIONS, key)
    ? DIMENSIONS[key]
    : undefined;
  if (known) return known;
  const words = key.replace(/_/g, " ");
  return {
    label: words.charAt(0).toUpperCase() + words.slice(1),
    icon: "meter",
  };
}
