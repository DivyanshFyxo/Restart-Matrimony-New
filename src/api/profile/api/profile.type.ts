/** ============================================================
 *  Profile feature — shared types
 *  Mirrors the Restart Matrimony backend API contract.
 * ============================================================ */

// ─── KYC ──────────────────────────────────────────────────────────────────────

export type KycStatus = 'pending' | 'in_review' | 'verified' | 'rejected';

export interface KycData {
  status: KycStatus;
  profileCompletion: number;
  submittedAt?: string;
  verifiedAt?: string;
  rejectionReason?: string;
}

// ─── Photo ────────────────────────────────────────────────────────────────────

export interface ProfilePhoto {
  id: string;
  url: string;
  isProfile: boolean;
  uploadedAt?: string;
}

export interface UploadPhotoResponse {
  url: string;
  fileId?: string | number;
}

// ─── Full profile (GET /user/profile) ─────────────────────────────────────────

export interface MyProfileResponse {
  id: string;
  firstName: string;
  lastName: string;
  /** Derived: `${firstName} ${lastName}` */
  name?: string;

  // Basic
  bio?: string;
  about?: string;
  fullName?: string;
  dateOfBirth?: string;
  age?: number;
  gender?: string;
  maritalStatus?: string;
  profileCreatedBy?: string;
  /** Display height (e.g. "170 cm"); `heightCm` carries the dropdown value. */
  height?: string | number;
  heightCm?: number;
  weight?: string | number;
  bloodGroup?: string;
  healthInfo?: string;
  phoneNumber?: string;
  email?: string;
  privacy?: string;

  // Location
  city?: string;
  state?: string;
  country?: string;

  // Background
  religion?: string;
  caste?: string;
  subCaste?: string;
  gothra?: string;
  zodiac?: string;
  motherTongue?: string;
  dosham?: string;

  // Education / career
  education?: string;
  highestEducation?: string;
  college?: string;
  employedIn?: string;
  occupation?: string;
  organization?: string;
  annualIncome?: string | number | null;
  /** Raw range minimum from the API (dropdown value), kept for edit-profile prefill. */
  annualIncomeAmount?: number | null;
  nativePlace?: string;
  workCity?: string;
  workState?: string;

  // Personal / family
  childrenCount?: number;
  childrenLivingWith?: string;
  familyStatus?: string;
  familyType?: string;
  fatherName?: string;
  motherOccupation?: string;
  numberOfSiblings?: number;
  aboutFamily?: string;
  disability?: string;

  // Lifestyle
  drinkingSmoking?: string;
  diet?: string;
  smoke?: string;
  drink?: string;
  pets?: string;
  starSign?: string;
  hobbies?: string;
  aboutMe?: string;

  // Arrays
  interests?: string[];
  language?: string[];
  photos?: string[];
  profilePhoto?: string;
  /** Server reference used when saving the photo, kept separate from its display URL. */
  profilePhotoReference?: string | number;
  galleryPictureReferences?: (string | number)[];
  displayPicture?: string | number;
  galleryPictures?: (string | number)[];

  // Completion
  profileCompletion?: number;
  basicInfoCompleted?: boolean;
  kycStatus?: KycStatus;
  plan?: 'free' | 'premium';
  photoCount?: number;

  // Relationship / Match context (when viewing another user's profile)
  matchPercent?: number;
  isSaved?: boolean;
  interestStatus?: string;
  /** From `relation` on GET /user/profile/:id — who sent the interest. */
  interestSentByMe?: boolean;
  likedByMe?: boolean;
  /** True only when the two users are connected (interest accepted). */
  isConnected?: boolean;
  isOnline?: boolean;
  lastSeenAt?: string;

  createdAt?: string;
  updatedAt?: string;
}

// ─── Update profile (PATCH /user/profile) ─────────────────────────────────────

export type UpdateProfilePayload = Partial<Omit<MyProfileResponse, 'id' | 'createdAt' | 'updatedAt' | 'kycStatus' | 'plan' | 'profileCompletion'>>;

// ─── Partner preferences (GET/PUT /user/profile/preferences) ──────────────────

export interface ProfilePreferences {
  ageMin?: number;
  ageMax?: number;
  heightMin?: number;
  heightMax?: number;
  maritalStatus?: string[];
  religion?: string;
  caste?: string[];
  education?: string[];
  income?: string[];
  employedIn?: string[];
  diet?: string[];
  city?: string;
  [key: string]: unknown;
}

// ─── Interactions stats (GET /user/interactions/stats) ────────────────────────

export interface InteractionStats {
  profileViews: number;
  totalMatches: number;
  interestsSent: number;
  interestsReceived: number;
  totalChats: number;
}

// ─── Interest item (sent/received) ────────────────────────────────────────────

export type InterestStatus = 'pending' | 'accepted' | 'rejected' | 'withdrawn';

export interface InterestItem {
  id: string;
  status: InterestStatus;
  createdAt: string;
  sender: ProfileSummary;
  receiver: ProfileSummary;
}

// ─── Profile summary (used in matches / interactions) ─────────────────────────

export interface ProfileSummary {
  id: string;
  name: string;
  age?: number;
  gender?: string;
  zodiac?: string;
  city?: string;
  occupation?: string;
  profilePhoto?: string;
  bio?: string;
  interests?: string[];
  kycStatus?: KycStatus;
  matchPercent?: number;
  /** Live presence from the socket / API response */
  isOnline?: boolean;
  lastSeenAt?: string;
  height?: number;
  religion?: string;
  maritalStatus?: string;
  completeness?: number;
  /** e.g. SENT / PENDING_SENT / RECEIVED / ACCEPTED, when the API provides it. */
  interestStatus?: string;
}

// ─── Match suggestion (GET /user/matches/suggestions) ─────────────────────────

export interface MatchSuggestion {
  id: string;
  profile: ProfileSummary;
  matchPercent: number;
  commonInterests?: string[];
  createdAt?: string;
}

// ─── Restart Meter (GET /user/matches/restart-meter) ──────────────────────────

export interface RestartMeterScore {
  score: number;
  level: 'low' | 'medium' | 'high';
  assessmentCompleted: boolean;
  lastAssessedAt?: string;
  breakdown?: Record<string, number>;
  summary?: string;
}

// ─── Interest status (GET /user/interests/status/:userId) ────────────────────────

export interface InterestStatusResponse {
  sent: {
    id: string;
    status: InterestStatus;
  } | null;
  received: {
    id: string;
    status: InterestStatus;
  } | null;
  isConnected: boolean;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}
