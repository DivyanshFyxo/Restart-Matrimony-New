export interface MatchProfile {
  id: string;
  name: string;
  age: number;
  profession: string;
  city: string;
  distanceKm: number;
  matchPercent: number;
  photo: string;
  bio: string;
  interests: string[];
  verified?: boolean;
  gender?: string;
}

export function getInitials(name: string): string {
  return name.trim().split(' ').filter(Boolean).slice(0, 2)
    .map((part) => part.charAt(0)).join('').toUpperCase();
}
