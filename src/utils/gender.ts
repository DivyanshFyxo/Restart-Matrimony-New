/** Whom a member is shown in Discover, for when the API leaves the gender out. */
export function oppositeGender(gender?: string | null): 'male' | 'female' | undefined {
  if (/^male$/i.test(gender ?? '')) return 'female';
  if (/^female$/i.test(gender ?? '')) return 'male';
  return undefined;
}
