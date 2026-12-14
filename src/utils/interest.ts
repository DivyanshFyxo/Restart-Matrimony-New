export type InterestCardState = 'none' | 'sent' | 'received' | 'accepted';

/**
 * Maps the API's interestStatus to the state a compact card/button should show.
 * Mirrors the profile screen semantics: a bare PENDING with no received
 * interest means "sent by me, awaiting response".
 */
export function interestCardState(status: string | undefined | null): InterestCardState {
  switch (status?.trim().toUpperCase()) {
    case 'SENT':
    case 'PENDING_SENT':
    case 'PENDING':
      return 'sent';
    case 'RECEIVED':
    case 'INTEREST_RECEIVED':
      return 'received';
    case 'ACCEPTED':
      return 'accepted';
    default:
      return 'none';
  }
}

export function hasSentInterest(status: string | undefined | null): boolean {
  const state = interestCardState(status);
  return state === 'sent' || state === 'accepted';
}
