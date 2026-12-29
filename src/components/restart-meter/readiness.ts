export type ReadinessLevel = "low" | "medium" | "high";

/** Where each stage of the journey ends, as a score. */
export const STAGES = [
  { id: "low", label: "Healing", end: 40 },
  { id: "medium", label: "Opening up", end: 70 },
  { id: "high", label: "Ready", end: 100 },
] as const;

const TEXT: Record<ReadinessLevel, { title: string; desc: string }> = {
  high: {
    title: "You're ready for a new start",
    desc: "Your heart is open again. Go at your own pace.",
  },
  medium: {
    title: "You're opening up again",
    desc: "You are getting there, one step at a time.",
  },
  low: {
    title: "You're still healing",
    desc: "Take your time. Healing is not a race.",
  },
};

/** The server's level wins; the score decides only when it is missing. */
export function readinessOf(score: number, level?: string) {
  const id: ReadinessLevel =
    level === "low" || level === "medium" || level === "high"
      ? level
      : score >= 70
        ? "high"
        : score >= 40
          ? "medium"
          : "low";
  return { id, ...TEXT[id] };
}
