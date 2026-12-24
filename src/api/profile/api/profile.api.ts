import { extractApiData } from '@/api/client/apiResponse';
import { apiClient } from '@/api/client/client';
import { API_ENDPOINTS } from '@/api/client/endpoints';
import { env } from '@/config/env';
import { placeId, placeName } from '@/utils/place';

import type {
  InteractionStats,
  InterestItem,
  InterestStatusResponse,
  MatchSuggestion,
  MyProfileResponse,
  PaginatedResponse,
  ProfilePreferences,
  ProfileSummary,
  UpdatePreferencesPayload,
  UpdateProfilePayload,
  UploadPhotoResponse,
} from './profile.type';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function toProfileSummary(raw: Record<string, unknown>): ProfileSummary {
  const firstName = (raw.firstName as string | undefined) ?? '';
  const lastName = (raw.lastName as string | undefined) ?? '';
  const joined = [firstName, lastName].filter(Boolean).join(' ');
  const photoRaw = raw.displayPicture ?? raw.profilePhoto ?? raw.photo;
  return {
    id: (raw.userId as string | undefined) ?? (raw.id as string | undefined) ?? (raw._id as string | undefined) ?? '',
    name: joined || ((raw.name as string | undefined) ?? 'User'),
    age: raw.age as number | undefined,
    gender: typeof raw.gender === 'string' ? raw.gender : undefined,
    zodiac: titleCase(
      typeof raw.zodiac === 'string'
        ? raw.zodiac
        : typeof raw.starSign === 'string'
          ? raw.starSign
          : undefined,
    ),
    city: placeName(raw.city),
    state: placeName(raw.state),
    occupation: (raw.occupation as string | undefined) ?? (raw.profession as string | undefined),
    profilePhoto: typeof photoRaw === 'string' && photoRaw ? photoRaw : undefined,
    bio: (raw.bio as string | undefined) ?? (raw.aboutMe as string | undefined),
    interests: Array.isArray(raw.interests) ? raw.interests.filter((item): item is string => typeof item === 'string') : undefined,
    matchPercent: raw.matchPercent as number | undefined,
    kycStatus: raw.kycStatus as ProfileSummary['kycStatus'],
    isOnline: typeof raw.isOnline === 'boolean' ? raw.isOnline : undefined,
    lastSeenAt: raw.lastSeenAt as string | undefined,
    height: raw.height as number | undefined,
    religion: raw.religion as string | undefined,
    maritalStatus: raw.maritalStatus as string | undefined,
    completeness: raw.completeness as number | undefined,
    interestStatus: typeof raw.interestStatus === 'string' ? raw.interestStatus.toUpperCase() : undefined,
  };
}

/** Unwraps the nested `user` object from saved/liked list items. */
function extractUser(item: Record<string, unknown>): Record<string, unknown> {
  const user = item.user;
  if (typeof user === 'object' && user !== null && !Array.isArray(user)) {
    return user as Record<string, unknown>;
  }
  return item;
}

// ─── Response normalisation ───────────────────────────────────────────────────

type RawRecord = Record<string, unknown>;

const asRecord = (value: unknown): RawRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as RawRecord)
    : {};

const readString = (value: unknown): string | undefined => {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed ? trimmed : undefined;
  }
  return undefined;
};

const readId = (...values: unknown[]): string | undefined => {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  }
  return undefined;
};

const firstString = (...values: unknown[]): string | undefined => {
  for (const value of values) {
    const text = readString(value);
    if (text) return text;
  }
  return undefined;
};

const firstArray = (...values: unknown[]): unknown[] => {
  for (const value of values) {
    if (Array.isArray(value)) return value;
  }
  return [];
};

const readNumber = (value: unknown): number | undefined => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return undefined;
};

const titleCase = (value?: string): string | undefined => {
  if (!value) return undefined;
  return value
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

function toBackendProfile(profile: Record<string, unknown>): Record<string, unknown> {
  const { id: _id, about, bio, interests, education, language, profilePhoto, photos, ...fields } = profile;
  const normalized: Record<string, unknown> = { ...fields };

  const date = fields.dateOfBirth;
  if (typeof date === 'string') {
    const displayDate = date.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (displayDate) normalized.dateOfBirth = `${displayDate[3]}-${displayDate[2]}-${displayDate[1]}`;
  }

  const height = fields.height;
  if (typeof height === 'string') {
    const metric = height.trim().match(/^(\d+(?:\.\d+)?)\s*(?:cm)?$/i);
    const imperial = height.match(/^(\d+)\s*['’]\s*(\d+)\s*"?$/);
    if (metric && Number(metric[1]) > 0) normalized.height = Number(metric[1]);
    else if (imperial) normalized.height = Math.round((Number(imperial[1]) * 12 + Number(imperial[2])) * 2.54);
    else delete normalized.height;
  }

  if (about ?? bio) normalized.aboutMe = about ?? bio;
  if (interests) normalized.hobbies = Array.isArray(interests) ? interests.join(', ') : interests;
  if (education) normalized.highestEducation = education;
  if (language) normalized.motherTongue = Array.isArray(language) ? language.join(', ') : language;
  if (profilePhoto) normalized.displayPicture = profilePhoto;
  if (photos) normalized.galleryPictures = photos;
  if (typeof fields.annualIncome === 'string') {
    if (fields.annualIncome.trim() === 'Prefer not to say') {
      normalized.annualIncome = null;
    } else {
      const amount = Number(fields.annualIncome.replace(/[^\d.]/g, ''));
      if (Number.isFinite(amount)) normalized.annualIncome = amount;
    }
  }

  for (const key of ['weight', 'numberOfSiblings']) {
    if (typeof normalized[key] === 'string') {
      const amount = Number((normalized[key] as string).replace(/[^\d.]/g, ''));
      if (Number.isFinite(amount)) normalized[key] = amount;
    }
  }

  for (const key of ['gender', 'maritalStatus', 'profileCreatedBy', 'bloodGroup', 'privacy', 'employedIn', 'diet', 'smoke', 'drink', 'familyType', 'familyStatus']) {
    if (typeof normalized[key] === 'string') {
      normalized[key] = (normalized[key] as string).trim().toUpperCase().replace(/[\s-]+/g, '_');
    }
  }
  delete normalized.about;
  delete normalized.bio;
  delete normalized.interests;
  delete normalized.education;
  delete normalized.language;
  delete normalized.profilePhoto;
  delete normalized.photos;
  return Object.fromEntries(Object.entries(normalized).filter(([, value]) => value !== undefined));
}

/** Uploads are stored on S3; CloudFront serves the same object keys with caching. */
const MEDIA_CDN = 'https://dlk93nsgy9eri.cloudfront.net';
const S3_URL_PATTERN = /^https?:\/\/[^.]+\.s3[.-][a-z0-9-]+\.amazonaws\.com\/(.+)$/i;

const resolvePhotoUrl = (value: string): string => {
  const url = value.trim();
  if (!url) return url;
  // Some deployments return object paths instead of absolute URLs.
  if (url.startsWith('/')) return `${env.apiUrl}${url}`;
  const s3Match = url.match(S3_URL_PATTERN);
  const objectPath = s3Match?.[1]?.split(/[?#]/, 1)[0];
  return objectPath ? `${MEDIA_CDN}/${objectPath}` : url;
};

const readPhotoUrl = (value: unknown, depth = 0): string | undefined => {
  if (typeof value === 'string') {
    const url = value.trim();
    return url ? resolvePhotoUrl(url) : undefined;
  }
  if (depth >= 2) return undefined;
  const record = asRecord(value);
  const direct = firstString(
    record.url,
    record.secure_url,
    record.uri,
    record.path,
    record.imageUrl,
    record.imageURL,
    record.fileUrl,
    record.fileURL,
    record.src,
    record.image,
    record.location,
  );
  if (direct) return resolvePhotoUrl(direct);
  return readPhotoUrl(record.media, depth + 1) ?? readPhotoUrl(record.file, depth + 1);
};

const readPhotoReference = (value: unknown, depth = 0): string | number | undefined => {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const url = value.trim();
    const s3Match = url.match(S3_URL_PATTERN);
    if (s3Match?.[1]) {
      const objectPath = s3Match[1].split(/[?#]/, 1)[0];
      return `https://restart-matrimony.s3.ap-south-1.amazonaws.com/${objectPath}`;
    }
    if (url.startsWith(`${MEDIA_CDN}/`)) {
      return `https://restart-matrimony.s3.ap-south-1.amazonaws.com/${url.slice(MEDIA_CDN.length + 1)}`;
    }
    return url || undefined;
  }
  if (depth >= 3) return undefined;
  const record = asRecord(value);
  const id = record.mediaId ?? record.media_id ?? record.fileId ?? record.id;
  if (typeof id === 'string' || typeof id === 'number') return id;
  const direct = firstString(record.url, record.fileUrl, record.fileURL, record.imageUrl, record.imageURL, record.path);
  if (direct) return readPhotoReference(direct, depth + 1);
  return readPhotoReference(record.media, depth + 1) ?? readPhotoReference(record.file, depth + 1);
};

const readList = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (typeof item === 'string') return readString(item);
        const record = asRecord(item);
        return firstString(record.name, record.label, record.title, record.value);
      })
      .filter((item): item is string => Boolean(item));
  }
  const text = readString(value);
  return text ? text.split(',').map((item) => item.trim()).filter(Boolean) : [];
};

const formatHeight = (value: unknown): string | undefined => {
  const numeric = readNumber(value);
  if (numeric) return `${Math.round(numeric)} cm`;
  return readString(value);
};

/** Raw height in cm, matching the values of the `height` dropdown. */
const parseHeightCm = (value: unknown): number | undefined => {
  const numeric = readNumber(value);
  if (numeric) return Math.round(numeric);
  const text = readString(value);
  if (!text) return undefined;
  const imperial = text.match(/^(\d+)\s*['’]\s*(\d+)\s*"?/);
  if (imperial) return Math.round((Number(imperial[1]) * 12 + Number(imperial[2])) * 2.54);
  const metric = text.match(/^(\d+(?:\.\d+)?)\s*(?:cm)?$/i);
  return metric ? Math.round(Number(metric[1])) : undefined;
};

const formatIncome = (value: unknown): string | undefined => {
  const numeric = readNumber(value);
  if (numeric !== undefined) {
    if (numeric <= 0) return undefined;
    const lakhs = numeric / 100000;
    return `₹${Number.isInteger(lakhs) ? lakhs : lakhs.toFixed(1)} LPA`;
  }
  const text = readString(value);
  if (text && Number(text.replace(/[^\d.]/g, '')) === 0) return undefined;
  return text;
};

function calculateAge(dateOfBirth?: string): number | undefined {
  if (!dateOfBirth) return undefined;
  const birth = new Date(dateOfBirth);
  if (Number.isNaN(birth.getTime())) return undefined;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const monthDiff = now.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) age -= 1;
  return age > 0 && age < 120 ? age : undefined;
}

/**
 * The backend returns the profile split into sections
 * (`profile.basicInfo`, `profile.physicalInfo`, …) alongside `user`.
 * Other deployments return a flat object, so every field falls back to it.
 */
function normalizeMyProfile(rawValue: unknown): MyProfileResponse {
  const raw = asRecord(rawValue);
  const user = asRecord(raw.user);
  const grouped = asRecord(raw.profile);
  // Viewing another user wraps the profile in an envelope:
  // `{ userId, isOnline, profile: {...}, card: {...}, relation: {...} }`.
  const card = asRecord(raw.card);
  const relation = asRecord(raw.relation);
  const basic = asRecord(grouped.basicInfo ?? raw.basicInfo);
  const physical = asRecord(grouped.physicalInfo ?? raw.physicalInfo);
  const religious = asRecord(grouped.religiousInfo ?? raw.religiousInfo);
  const career = asRecord(grouped.educationCareer ?? raw.educationCareer);
  const location = asRecord(grouped.locationInfo ?? raw.locationInfo);
  const family = asRecord(grouped.familyInfo ?? raw.familyInfo);
  const personal = asRecord(grouped.personalInfo ?? raw.personalInfo);
  const media = asRecord(grouped.media ?? raw.media);
  const flatMedia = asRecord(raw.media);
  const settings = asRecord(grouped.settings ?? raw.settings);
  const completeness = asRecord(grouped.completeness ?? raw.completeness);

  const fullName = firstString(basic.fullName, user.fullName, raw.fullName, raw.name);
  const nameParts = (fullName ?? '').split(/\s+/).filter(Boolean);
  const firstName = firstString(raw.firstName, basic.firstName, card.firstName) ?? nameParts[0] ?? '';
  const lastName = firstString(raw.lastName, basic.lastName, card.lastName) ?? nameParts.slice(1).join(' ');

  const dateOfBirth = firstString(basic.dateOfBirth, user.dateOfBirth, raw.dateOfBirth, raw.dob);
  const gallery = firstArray(
    media.gallery,
    media.images,
    media.photos,
    media.galleryPhotos,
    media.galleryPictures,
    flatMedia.gallery,
    flatMedia.images,
    flatMedia.photos,
    flatMedia.galleryPhotos,
    flatMedia.galleryPictures,
    raw.gallery,
    raw.galleryPictures,
    raw.photos,
  );
  const photoReferences = new Map<string, string | number>();
  for (const item of gallery) {
    const url = readPhotoUrl(item);
    if (url && !photoReferences.has(url)) photoReferences.set(url, readPhotoReference(item) ?? url);
  }
  const photos = Array.from(photoReferences.keys());
  const galleryPictureReferences = photos.map((url) => photoReferences.get(url) ?? url);

  const profilePhoto = firstString(
    readPhotoUrl(media.displayPicture),
    readPhotoUrl(flatMedia.displayPicture),
    readPhotoUrl(flatMedia.profilePhoto),
    readPhotoUrl(basic.displayPicture),
    readPhotoUrl(basic.profilePhoto),
    readPhotoUrl(user.profilePhoto),
    readPhotoUrl(user.avatar),
    readPhotoUrl(raw.profilePhoto),
    readPhotoUrl(raw.displayPicture),
    readPhotoUrl(card.displayPicture),
    readPhotoUrl(raw.avatar),
    photos[0],
  );
  const profilePhotoReference =
    readPhotoReference(media.displayPicture) ??
    readPhotoReference(flatMedia.displayPicture) ??
    readPhotoReference(flatMedia.profilePhoto) ??
    readPhotoReference(raw.profilePhoto) ??
    readPhotoReference(raw.displayPicture) ??
    (profilePhoto ? photoReferences.get(profilePhoto) : undefined) ??
    galleryPictureReferences[0];

  const drink = titleCase(firstString(personal.drink, raw.drink));
  const smoke = titleCase(firstString(personal.smoke, raw.smoke));

  const incomeRaw = career.annualIncome ?? raw.annualIncome ?? raw.income;
  const weightRaw = physical.weight ?? raw.weight;
  const weightNumber = readNumber(weightRaw);
  const hobbiesList = readList(personal.hobbies ?? raw.hobbies ?? raw.interests);
  const zodiac = firstString(religious.zodiac, raw.zodiac, raw.starSign);

  return {
    id: readId(user.id, user._id, raw.id, raw._id, raw.userId, card.userId, grouped.userId, basic.userId) ?? '',
    firstName,
    lastName,
    name: fullName ?? [firstName, lastName].filter(Boolean).join(' '),
    fullName,
    dateOfBirth,
    age: readNumber(basic.age) ?? readNumber(raw.age) ?? readNumber(card.age) ?? calculateAge(dateOfBirth),
    gender: titleCase(firstString(basic.gender, raw.gender, card.gender)),
    maritalStatus: titleCase(firstString(basic.maritalStatus, raw.maritalStatus, card.maritalStatus)),
    profileCreatedBy: firstString(basic.profileCreatedBy, raw.profileCreatedBy, user.profileCreatedBy),
    height: formatHeight(physical.height ?? raw.height ?? card.height),
    heightCm: parseHeightCm(physical.height ?? raw.height ?? card.height),
    weight: weightNumber !== undefined ? String(weightNumber) : firstString(weightRaw),
    bloodGroup: firstString(physical.bloodGroup, basic.bloodGroup, raw.bloodGroup),
    healthInfo: firstString(physical.healthInfo, basic.healthInfo, personal.healthInfo, raw.healthInfo),
    email: firstString(user.email, raw.email, basic.email),
    privacy: firstString(basic.privacy, settings.privacy, media.privacy, raw.privacy, user.privacy),
    religion: firstString(religious.religion, raw.religion, card.religion),
    caste: firstString(religious.caste, raw.caste, card.caste),
    subCaste: firstString(religious.subCaste, raw.subCaste),
    gothra: firstString(religious.gothra, raw.gothra),
    motherTongue: firstString(religious.motherTongue, raw.motherTongue),
    starSign: zodiac,
    zodiac,
    education: firstString(career.highestEducation, raw.education, raw.highestEducation, card.highestEducation),
    highestEducation: firstString(career.highestEducation, raw.highestEducation, raw.education, card.highestEducation),
    college: firstString(career.college, raw.college),
    employedIn: titleCase(firstString(career.employedIn, raw.employedIn)),
    occupation: firstString(career.occupation, raw.occupation, card.occupation),
    organization: firstString(career.organization, raw.organization),
    annualIncome: formatIncome(incomeRaw),
    annualIncomeAmount: incomeRaw === null ? null : readNumber(incomeRaw),
    nativePlace: firstString(location.nativePlace, raw.nativePlace),
    city: placeName(location.city) ?? placeName(raw.city) ?? placeName(card.city),
    cityId: placeId(location.city),
    state: placeName(location.state) ?? placeName(raw.state) ?? placeName(card.state),
    stateId: placeId(location.state),
    pincode: firstString(asRecord(location.pincode).pincode),
    pincodeId: placeId(location.pincode),
    country: firstString(location.country, raw.country, card.country),
    familyType: titleCase(firstString(family.familyType, raw.familyType)),
    familyStatus: firstString(family.familyStatus, raw.familyStatus),
    fatherName: firstString(family.fatherName, raw.fatherName),
    motherOccupation: firstString(family.motherOccupation, raw.motherOccupation),
    numberOfSiblings: readNumber(family.numberOfSiblings ?? family.siblings ?? raw.numberOfSiblings ?? raw.siblings),
    aboutFamily: firstString(family.aboutFamily, raw.aboutFamily),
    childrenCount: readNumber(raw.childrenCount),
    about: firstString(personal.aboutMe, raw.about, raw.bio, family.aboutFamily),
    aboutMe: firstString(personal.aboutMe, raw.aboutMe, raw.about, raw.bio),
    interests: hobbiesList,
    hobbies: hobbiesList.join(', ') || firstString(personal.hobbies, raw.hobbies),
    diet: titleCase(firstString(personal.diet, raw.diet)),
    smoke,
    drink,
    drinkingSmoking: [drink, smoke].filter(Boolean).join(' · ') || undefined,
    pets: firstString(personal.pets, raw.pets),
    photos,
    profilePhoto,
    profilePhotoReference,
    galleryPictureReferences,
    profileCompletion:
      readNumber(grouped.completeness) ??
      readNumber(completeness.percentage) ??
      readNumber(completeness.percent) ??
      readNumber(card.completeness) ??
      readNumber(raw.profileCompletion) ??
      readNumber(user.profileCompletion),
    basicInfoCompleted: Boolean(fullName ?? basic.fullName ?? raw.firstName),
    kycStatus: firstString(raw.kycStatus, user.kycStatus) as MyProfileResponse['kycStatus'],
    phoneNumber: firstString(user.phone, raw.phone, raw.phoneNumber),
    plan: firstString(raw.plan, user.plan) as MyProfileResponse['plan'],
    matchPercent: readNumber(raw.matchPercent ?? raw.compatibility ?? card.matchPercent),
    isSaved: Boolean(relation.savedByMe ?? raw.isSaved ?? raw.isFavorite ?? grouped.isSaved),
    interestStatus: firstString(relation.interestStatus, raw.interestStatus),
    interestSentByMe:
      typeof relation.interestSentByMe === 'boolean' ? relation.interestSentByMe : undefined,
    likedByMe: typeof relation.likedByMe === 'boolean' ? relation.likedByMe : undefined,
    isConnected:
      typeof relation.isConnected === 'boolean' ? relation.isConnected : undefined,
    isOnline:
      typeof raw.isOnline === 'boolean'
        ? raw.isOnline
        : typeof card.isOnline === 'boolean'
          ? card.isOnline
          : undefined,
    lastSeenAt: firstString(raw.lastSeenAt, card.lastSeenAt),
    createdAt: firstString(grouped.createdAt, user.createdAt, raw.createdAt),
    updatedAt: firstString(grouped.updatedAt, raw.updatedAt),
  };
}

// ─── Profile API ──────────────────────────────────────────────────────────────

export const profileFeatureApi = {

  // ── My profile ──────────────────────────────────────────────────────────────

  async getMyProfile(): Promise<MyProfileResponse> {
    const response = await apiClient.get<unknown>(API_ENDPOINTS.PROFILE.BASE);
    return normalizeMyProfile(extractApiData<unknown>(response.data));
  },

  async updateMyProfile(payload: UpdateProfilePayload): Promise<MyProfileResponse> {
    const { phoneNumber, email, ...profile } = payload;
    const response = await apiClient.patch<unknown>(API_ENDPOINTS.PROFILE.BASE, {
      ...(phoneNumber ? { phone: phoneNumber } : {}),
      ...(email ? { email } : {}),
      profile: toBackendProfile(email ? { ...profile, email } : profile),
    });
    return normalizeMyProfile(extractApiData<unknown>(response.data));
  },

  // ── Photos ──────────────────────────────────────────────────────────────────

  async uploadPhoto(uri: string): Promise<UploadPhotoResponse> {
    const filename = uri.split('/').pop() ?? 'photo.jpg';
    const extension = filename.split('.').pop()?.toLowerCase();
    const type = extension === 'png' ? 'image/png'
      : extension === 'webp' ? 'image/webp'
        : extension === 'heic' || extension === 'heif' ? 'image/heic'
          : 'image/jpeg';

    const form = new FormData();
    // React Native FormData accepts this object shape
    form.append('files', { uri, name: filename, type } as unknown as Blob);

    // Override the client's JSON default so Axios preserves FormData instead
    // of serializing the native file part into a JSON object.
    const response = await apiClient.post<unknown>(API_ENDPOINTS.UPLOADS, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    const raw = extractApiData<unknown>(response.data);
    const record = asRecord(Array.isArray(raw) ? raw[0] : raw);
    const url =
      readPhotoUrl(record) ??
      readPhotoUrl(raw) ??
      readPhotoUrl(record.media) ??
      readPhotoUrl(record.file) ??
      readPhotoUrl(record.data) ??
      '';
    const fileId =
      (typeof record.mediaId === 'string' || typeof record.mediaId === 'number' ? record.mediaId : undefined) ??
      (typeof record.id === 'string' || typeof record.id === 'number' ? record.id : undefined) ??
      firstString(record._id, record.fileId, record.media_id, asRecord(record.media).id, asRecord(record.media).mediaId);

    return { url, fileId };
  },

  // ── Preferences ─────────────────────────────────────────────────────────────

  async getPreferences(): Promise<ProfilePreferences> {
    const response = await apiClient.get<unknown>(API_ENDPOINTS.PROFILE.PREFERENCES);
    return extractApiData<ProfilePreferences>(response.data);
  },

  async updatePreferences(payload: UpdatePreferencesPayload): Promise<ProfilePreferences> {
    const response = await apiClient.put<unknown>(API_ENDPOINTS.PROFILE.PREFERENCES, payload);
    return extractApiData<ProfilePreferences>(response.data);
  },

  // ── Saved / favourites ───────────────────────────────────────────────────────

  async getSavedProfiles(): Promise<ProfileSummary[]> {
    const response = await apiClient.get<unknown>(API_ENDPOINTS.PROFILE.SAVED, { params: { page: 1, limit: 50 } });
    const raw = extractApiData<unknown>(response.data);
    const items: Record<string, unknown>[] = Array.isArray(raw)
      ? raw
      : (raw as { items?: Record<string, unknown>[] })?.items ?? [];
    return items.map((item) => toProfileSummary(extractUser(item)));
  },

  async getSentLikes(page = 1, limit = 50): Promise<ProfileSummary[]> {
    const response = await apiClient.get<unknown>(API_ENDPOINTS.LIKES.SENT, { params: { page, limit } });
    const raw = extractApiData<unknown>(response.data);
    const items: Record<string, unknown>[] = Array.isArray(raw)
      ? raw
      : (raw as { items?: Record<string, unknown>[] })?.items ?? [];
    return items.map((item) => toProfileSummary(extractUser(item)));
  },

  async unlikeProfile(likeId: string): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.LIKES.UNLIKE_BY_ID(likeId));
  },

  async saveProfile(profileId: string): Promise<void> {
    await apiClient.post(API_ENDPOINTS.PROFILE.SAVED, { userId: profileId });
  },

  async unsaveProfile(profileId: string): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.PROFILE.SAVED_BY_ID(profileId));
  },

  // ── Discover / view profile ──────────────────────────────────────────────────

  async getProfileById(id: string): Promise<MyProfileResponse> {
    const response = await apiClient.get<unknown>(API_ENDPOINTS.PROFILE.BY_ID(id));
    return normalizeMyProfile(extractApiData<unknown>(response.data));
  },

  // ── Matches ──────────────────────────────────────────────────────────────────

  async getMatchSuggestions(page = 1, limit = 20): Promise<PaginatedResponse<MatchSuggestion>> {
    const response = await apiClient.get<unknown>(API_ENDPOINTS.MATCHES.SUGGESTIONS, {
      params: { page, limit },
    });
    const raw = extractApiData<Record<string, unknown>>(response.data);
    const items = (Array.isArray(raw) ? raw : (raw.items ?? raw.matches ?? [])) as Record<string, unknown>[];
    return {
      items: items.map((item) => ({
        id: (item.id as string | undefined) ?? '',
        profile: toProfileSummary((item.profile ?? item) as Record<string, unknown>),
        matchPercent: (item.matchPercent as number | undefined) ?? 0,
        commonInterests: item.commonInterests as string[] | undefined,
        createdAt: item.createdAt as string | undefined,
      })),
      total: (raw.total as number | undefined) ?? items.length,
      page: (raw.page as number | undefined) ?? page,
      limit: (raw.limit as number | undefined) ?? limit,
      hasMore: (raw.hasMore as boolean | undefined) ?? false,
    };
  },

  async getBestMatches(): Promise<MatchSuggestion[]> {
    const response = await apiClient.get<unknown>(API_ENDPOINTS.MATCHES.BEST, { params: { page: 1, limit: 10 } });
    const raw = extractApiData<unknown>(response.data);
    const items = (Array.isArray(raw) ? raw : asRecord(raw).items ?? asRecord(raw).matches ?? []) as Record<string, unknown>[];
    return items.map((item) => ({
      id: (item.id as string | undefined) ?? '',
      profile: toProfileSummary((item.profile ?? item) as Record<string, unknown>),
      matchPercent: (item.matchPercent as number | undefined) ?? 0,
    }));
  },

  // ── Interactions ─────────────────────────────────────────────────────────────

  async getInteractionStats(): Promise<InteractionStats> {
    const response = await apiClient.get<unknown>(API_ENDPOINTS.INTERACTIONS.STATS);
    return extractApiData<InteractionStats>(response.data);
  },

  // ── Interests ────────────────────────────────────────────────────────────────

  async sendInterest(profileId: string): Promise<void> {
    await apiClient.post(API_ENDPOINTS.INTERESTS.BASE, { toUserId: profileId });
  },

  async withdrawInterest(interestId: string): Promise<void> {
    await apiClient.patch(API_ENDPOINTS.INTERESTS.WITHDRAW_BY_ID(interestId));
  },

  async respondToInterest(interestId: string, action: 'accept' | 'reject'): Promise<void> {
    await apiClient.patch(API_ENDPOINTS.INTERESTS.RESPOND_BY_ID(interestId), {
      action: action === 'accept' ? 'ACCEPT' : 'REJECT',
    });
  },

  async getReceivedInterests(page = 1, limit = 20, status?: string): Promise<PaginatedResponse<InterestItem>> {
    const response = await apiClient.get<unknown>(API_ENDPOINTS.INTERESTS.RECEIVED, {
      params: { page, limit, status },
    });
    const raw = extractApiData<Record<string, unknown>>(response.data);
    const rawItems = (Array.isArray(raw) ? raw : (raw.items ?? [])) as Record<string, unknown>[];
    const items = rawItems.map((item) => {
      const interest = item as Record<string, unknown>;
      const userData = (interest.user ?? interest.sender ?? interest.receiver) as Record<string, unknown> | undefined;
      const profile = userData ? toProfileSummary(extractUser(userData)) : { id: '', name: 'Unknown' };
      // For received interests, the user is the sender
      return {
        ...interest,
        sender: profile,
        receiver: profile,
      };
    }) as InterestItem[];
    return {
      items,
      total: (raw.total as number | undefined) ?? items.length,
      page,
      limit,
      hasMore: (raw.hasMore as boolean | undefined) ?? false,
    };
  },

  async getSentInterests(page = 1, limit = 20, status?: string): Promise<PaginatedResponse<InterestItem>> {
    const response = await apiClient.get<unknown>(API_ENDPOINTS.INTERESTS.SENT, {
      params: { page, limit, status },
    });
    const raw = extractApiData<Record<string, unknown>>(response.data);
    const rawItems = (Array.isArray(raw) ? raw : (raw.items ?? [])) as Record<string, unknown>[];
    const items = rawItems.map((item) => {
      const interest = item as Record<string, unknown>;
      const userData = (interest.user ?? interest.sender ?? interest.receiver) as Record<string, unknown> | undefined;
      const profile = userData ? toProfileSummary(extractUser(userData)) : { id: '', name: 'Unknown' };
      // For sent interests, the user is the receiver
      return {
        ...interest,
        sender: profile,
        receiver: profile,
      };
    }) as InterestItem[];
    return {
      items,
      total: (raw.total as number | undefined) ?? items.length,
      page,
      limit,
      hasMore: (raw.hasMore as boolean | undefined) ?? false,
    };
  },

  async getInterestStatus(userId: string): Promise<InterestStatusResponse> {
    const response = await apiClient.get<unknown>(API_ENDPOINTS.INTERESTS.BY_ID(userId));
    return extractApiData<InterestStatusResponse>(response.data);
  },
};
