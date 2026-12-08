const DOB_PATTERN = /^(\d{2})\/(\d{2})\/(\d{4})$/;

export const MIN_AGE = 18;
export const MAX_AGE = 100;

/** Formats raw keystrokes as DD/MM/YYYY while the user types. */
export function maskDob(input: string): string {
  const digits = input.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

/** Parses DD/MM/YYYY into a local Date, rejecting impossible dates like 31/02. */
export function parseDob(value: string): Date | null {
  const match = DOB_PATTERN.exec(value);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(year, month - 1, day);
  const valid = date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  return valid ? date : null;
}

export function formatDob(date: Date): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${date.getFullYear()}`;
}

/** YYYY-MM-DD, the format the API expects. */
export function toIsoDate(date: Date): string {
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${mm}-${dd}`;
}

export function yearsAgo(years: number, from = new Date()): Date {
  return new Date(from.getFullYear() - years, from.getMonth(), from.getDate());
}

export function ageOn(date: Date, today = new Date()): number {
  let age = today.getFullYear() - date.getFullYear();
  const beforeBirthday =
    today.getMonth() < date.getMonth() || (today.getMonth() === date.getMonth() && today.getDate() < date.getDate());
  if (beforeBirthday) age -= 1;
  return age;
}
