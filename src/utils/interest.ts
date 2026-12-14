export type InterestCardState = "none" | "sent" | "received" | "accepted";

export function interestCardState(
  status: string | undefined | null,
): InterestCardState {
  switch (status?.trim().toUpperCase()) {
    case "SENT":
    case "PENDING_SENT":
    case "PENDING":
      return "sent";
    case "RECEIVED":
    case "INTEREST_RECEIVED":
      return "received";
    case "ACCEPTED":
      return "accepted";
    default:
      return "none";
  }
}

export function hasSentInterest(status: string | undefined | null): boolean {
  const state = interestCardState(status);
  return state === "sent" || state === "accepted";
}
