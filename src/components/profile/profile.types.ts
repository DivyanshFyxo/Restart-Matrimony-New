import type { IconName } from '@/components/ui/IconButton';

export interface ProfileStat { icon: IconName; label: string }
export interface InterestItem { icon: IconName; label: string }
export interface DemographicItem { icon: IconName; label: string }
export interface GalleryPhoto {
  id: string;
  uri?: string;
  colors: [string, string];
  aspectRatio: number;
}
export interface UserProfile {
  id: string;
  name: string;
  dob: string;
  maritalStatus: string;
  gender?: string;
  coverGradient: [string, string];
  topInterestTag: InterestItem;
  stats: ProfileStat[][];
  about: string;
  interests: InterestItem[];
  gallery: GalleryPhoto[];
  demographics: DemographicItem[];
  profilePhotoUri?: string;
}
