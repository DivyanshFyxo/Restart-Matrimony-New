export const COUNTRY_ISOS = ['IN', 'US', 'GB', 'AE', 'CA', 'AU', 'SG', 'NZ'] as const;

export type CountryIso = (typeof COUNTRY_ISOS)[number];

export type Country = {
  iso: CountryIso;
  name: string;
  dialCode: string;
  flag: string;
  /** National number without the dial code or a leading 0. */
  pattern: RegExp;
  maxLength: number;
};

export const COUNTRIES: Record<CountryIso, Country> = {
  IN: { iso: 'IN', name: 'India', dialCode: '+91', flag: '🇮🇳', pattern: /^[6-9]\d{9}$/, maxLength: 10 },
  US: { iso: 'US', name: 'United States', dialCode: '+1', flag: '🇺🇸', pattern: /^[2-9]\d{9}$/, maxLength: 10 },
  GB: { iso: 'GB', name: 'United Kingdom', dialCode: '+44', flag: '🇬🇧', pattern: /^7\d{9}$/, maxLength: 10 },
  AE: { iso: 'AE', name: 'United Arab Emirates', dialCode: '+971', flag: '🇦🇪', pattern: /^5\d{8}$/, maxLength: 9 },
  CA: { iso: 'CA', name: 'Canada', dialCode: '+1', flag: '🇨🇦', pattern: /^[2-9]\d{9}$/, maxLength: 10 },
  AU: { iso: 'AU', name: 'Australia', dialCode: '+61', flag: '🇦🇺', pattern: /^4\d{8}$/, maxLength: 9 },
  SG: { iso: 'SG', name: 'Singapore', dialCode: '+65', flag: '🇸🇬', pattern: /^[89]\d{7}$/, maxLength: 8 },
  NZ: { iso: 'NZ', name: 'New Zealand', dialCode: '+64', flag: '🇳🇿', pattern: /^2\d{7,9}$/, maxLength: 10 },
};

export const DEFAULT_COUNTRY: CountryIso = 'IN';

/**
 * Cleans typed or pasted input into a national number: drops spaces/symbols,
 * a pasted dial code (+91 / 0091 / 91…) and a trunk 0, then caps the length.
 */
export function normalizeNationalNumber(countryIso: CountryIso, input: string): string {
  const { dialCode, maxLength } = COUNTRIES[countryIso];
  let digits = input.replace(/\D/g, '');
  const dialDigits = dialCode.slice(1);
  if (digits.length > maxLength) {
    if (digits.startsWith(`00${dialDigits}`)) digits = digits.slice(dialDigits.length + 2);
    else if (digits.startsWith(dialDigits)) digits = digits.slice(dialDigits.length);
  }
  if (digits.length > maxLength && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.startsWith('0')) digits = digits.replace(/^0+/, '');
  return digits.slice(0, maxLength);
}

export function toE164(countryIso: CountryIso, nationalNumber: string): string {
  return `${COUNTRIES[countryIso].dialCode}${nationalNumber}`;
}

/** Longest dial codes first so +971 wins over shorter overlapping prefixes. */
const COUNTRIES_BY_LONGEST_DIAL_CODE = Object.values(COUNTRIES).sort(
  (a, b) => b.dialCode.length - a.dialCode.length,
);

/**
 * The backend validates `mobile` as a national number (10 digits for India),
 * not E.164. Accept either form and strip a country code or trunk prefix.
 */
export function toApiMobile(input: string): string {
  const digits = input.replace(/\D/g, '');
  const country = COUNTRIES_BY_LONGEST_DIAL_CODE.find(
    ({ dialCode, maxLength }) => digits.startsWith(dialCode.slice(1)) && digits.length > maxLength,
  );
  return normalizeNationalNumber(country?.iso ?? DEFAULT_COUNTRY, input);
}
