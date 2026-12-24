import { placeName } from '@/utils/place';
import { extractApiData } from '@/api/client/apiResponse';
import { apiClient } from '@/api/client/client';
import { API_ENDPOINTS } from '@/api/client/endpoints';
import { interestsApi, type Interest } from '@/api/interests';
import {
    homeUserSchema,
    profileSummarySchema,
    homeFeedSchema,
    zodiacSchema,
    type HomeFeed,
    type ProfileSummary,
} from '@/schemas/home';

function readNonEmptyString(value: unknown): string | undefined {
    if (typeof value !== 'string') return undefined;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
}

function readNumberValue(value: unknown): number | undefined {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim().length > 0) {
        const parsed = Number(value);
        if (Number.isFinite(parsed)) return parsed;
    }
    return undefined;
}

function readPhotoValue(value: unknown): string | number | undefined {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string') return readNonEmptyString(value);
    if (typeof value === 'object' && value !== null) {
        const record = value as Record<string, unknown>;
        return (
            readNonEmptyString(record.url) ??
            readNonEmptyString(record.secure_url) ??
            readNonEmptyString(record.uri) ??
            readNonEmptyString(record.path) ??
            readNonEmptyString(record.imageUrl) ??
            readNonEmptyString(record.fileUrl)
        );
    }
    return undefined;
}

/** Normalises API casing ("aries", "SAGITTARIUS") to the schema's display form. */
function readZodiac(value: unknown): string | undefined {
    const text = readNonEmptyString(value);
    if (!text) return undefined;
    const normalized = text.toLowerCase();
    return zodiacSchema.options.find((sign) => sign.toLowerCase() === normalized);
}

function calcAge(dob: string): number {
    const date = new Date(dob);
    if (Number.isNaN(date.getTime())) return 0;
    const now = new Date();
    let age = now.getFullYear() - date.getFullYear();
    if (
        now.getMonth() < date.getMonth() ||
        (now.getMonth() === date.getMonth() && now.getDate() < date.getDate())
    ) {
        age -= 1;
    }
    return age;
}

function mapRawProfile(
    p: Record<string, unknown>,
    wrapper?: Record<string, unknown>,
): ProfileSummary {
    const firstName = readNonEmptyString(p.firstName) ?? '';
    const lastName = readNonEmptyString(p.lastName) ?? '';
    const fullName =
        [firstName, lastName].filter(Boolean).join(' ') ||
        readNonEmptyString(p.fullName) ||
        readNonEmptyString(p.name) ||
        'User';
    const dob = readNonEmptyString(p.dateOfBirth) ?? readNonEmptyString(p.dob);

    const rawPhotos = Array.isArray(p.photos)
        ? p.photos
        : Array.isArray(p.galleryPictures)
          ? p.galleryPictures
          : [];
    const firstGalleryPhoto = rawPhotos.map(readPhotoValue).find((v) => v !== undefined);

    const photo =
        readPhotoValue(p.profilePhoto) ??
        readPhotoValue(p.displayPicture) ??
        readPhotoValue(p.avatar) ??
        readPhotoValue(p.photo) ??
        firstGalleryPhoto;

    const rawAge = readNumberValue(p.age);
    const computedAge = rawAge !== undefined ? Math.round(rawAge) : dob ? calcAge(dob) : 0;

    const rawId =
        p.id ??
        p._id ??
        p.userId ??
        wrapper?.userId ??
        wrapper?.targetUserId ??
        wrapper?.otherUserId ??
        wrapper?.id ??
        wrapper?._id;
    if (rawId === undefined || rawId === null || String(rawId).trim().length === 0) {
        throw new Error('Profile is missing its user ID.');
    }

    const location =
        typeof p.location === 'object' && p.location !== null
            ? (p.location as Record<string, unknown>)
            : undefined;
    const city = placeName(p.city) ?? placeName(location?.city);
    const profession = readNonEmptyString(p.occupation) ?? readNonEmptyString(p.profession);

    const rawMatch =
        readNumberValue(p.matchPercent) ??
        readNumberValue(p.compatibility) ??
        readNumberValue(p.matchScore) ??
        readNumberValue(wrapper?.matchPercent) ??
        readNumberValue(wrapper?.matchScore) ??
        readNumberValue(wrapper?.compatibility);
    const matchPercent =
        rawMatch !== undefined ? Math.min(100, Math.max(0, Math.round(rawMatch))) : undefined;

    const interactionType = readNonEmptyString(
        wrapper?.interactionType ?? p.interactionType ?? wrapper?.type,
    );
    const interactionAt = readNonEmptyString(
        wrapper?.lastInteractionAt ??
            wrapper?.interactionAt ??
            wrapper?.updatedAt ??
            wrapper?.createdAt ??
            p.interactionAt,
    );

    return profileSummarySchema.parse({
        id: String(rawId),
        name: fullName,
        age: computedAge > 0 ? computedAge : undefined,
        gender: readNonEmptyString(p.gender),
        city,
        profession,
        photo,
        zodiac: readZodiac(p.zodiac ?? p.starSign ?? p.zodiacSign),
        matchPercent,
        interestStatus: readNonEmptyString(p.interestStatus ?? wrapper?.interestStatus)?.toUpperCase(),
        isFavorite: Boolean(p.isFavorite ?? p.isSaved ?? wrapper?.isFavorite),
        ...(interactionType ? { interactionType } : {}),
        ...(interactionAt ? { interactionAt } : {}),
    });
}

export const homeApi = {
    async getFeed(): Promise<HomeFeed> {
        const response = await apiClient.get<unknown>(API_ENDPOINTS.HOME);
        const responseData = extractApiData<unknown>(response.data);
        const raw = (responseData && typeof responseData === 'object' ? responseData : {}) as Record<string, unknown>;

        const rawUser = (raw.user ?? raw.basicInfo ?? {}) as Record<string, unknown>;
        const kyc = (raw.kycProgress ?? raw.kyc ?? {}) as Record<string, unknown>;
        const firstName = (rawUser.firstName as string | undefined) ?? '';
        const lastName = (rawUser.lastName as string | undefined) ?? '';
        const displayName =
            [firstName, lastName].filter(Boolean).join(' ') ||
            (rawUser.name as string | undefined) ||
            'User';

        const user = homeUserSchema.parse({
            id: String(
                rawUser.id ?? rawUser._id ?? rawUser.userId ?? 'me',
            ),
            name: displayName,
            bio: (rawUser.bio as string | undefined) ?? '',
            avatar:
                readPhotoValue(rawUser.profilePhoto) ??
                readPhotoValue(rawUser.avatar) ??
                readPhotoValue(rawUser.displayPicture),
            profileCompletion:
                (kyc.profileCompletion as number | undefined) ??
                (raw.profileCompletion as number | undefined) ??
                (raw.kycPercent as number | undefined) ??
                (rawUser.profileCompletion as number | undefined) ??
                0,
            basicInfoCompleted:
                (raw.basicInfoCompleted as boolean | undefined) ??
                (rawUser.basicInfoCompleted as boolean | undefined) ??
                Boolean(rawUser.firstName),
            kycStatus:
                (kyc.status as 'pending' | 'in_review' | 'verified' | undefined) ??
                (rawUser.kycStatus as 'pending' | 'in_review' | 'verified' | undefined) ??
                ((rawUser.kycVerified as boolean | undefined) ? 'verified' : 'pending'),
            plan: (rawUser.plan as 'free' | 'premium' | undefined) ?? 'free',
            photoCount:
                (rawUser.photoCount as number | undefined) ??
                (Array.isArray(rawUser.photos) ? (rawUser.photos as unknown[]).length : 0),
        });

        const rawInteractions = Array.isArray(raw.lastInteractedProfiles)
            ? (raw.lastInteractedProfiles as Record<string, unknown>[])
            : Array.isArray(raw.recentInteractions)
              ? (raw.recentInteractions as Record<string, unknown>[])
              : Array.isArray(raw.interactions)
                ? (raw.interactions as Record<string, unknown>[])
              : [];

        const rawMatches = Array.isArray(raw.bestMatches)
            ? (raw.bestMatches as Record<string, unknown>[])
            : Array.isArray(raw.matches)
              ? (raw.matches as Record<string, unknown>[])
              : [];

        const extractProfile = (item: Record<string, unknown>): Record<string, unknown> => {
            // Home API returns interactions as { interactionType, user: {...} }.
            const profileField =
                item.user ??
                item.otherUser ??
                item.profile ??
                item.sender ??
                item.receiver ??
                item.targetUser ??
                item.interactedUser ??
                item.fromUser ??
                item.toUser;
            return (typeof profileField === 'object' && profileField !== null
                ? profileField
                : item) as Record<string, unknown>;
        };

        const mapProfiles = (items: Record<string, unknown>[]) => items
            .map((item) => {
                try {
                    return mapRawProfile(extractProfile(item), item);
                } catch {
                    return null;
                }
            })
            .filter((profile): profile is ProfileSummary => profile !== null);

        const feed = homeFeedSchema.parse({
            user,
            banners: Array.isArray(raw.banners) ? raw.banners : [],
            recentInteractions: mapProfiles(rawInteractions),
            matches: mapProfiles(rawMatches),
            howItWorks: Array.isArray(raw.howItWorks) ? raw.howItWorks : [],
            proTips: Array.isArray(raw.proTips) ? raw.proTips : [],
        });

        // The feed API doesn't report interestStatus on matches, so the
        // send-interest icon can't reflect state after a refetch/remount.
        // Stamp it from sent/received interests (best-effort: any failure
        // just leaves the cards in the default state). Server-provided
        // values, when present, win.
        const needsStatus = feed.matches.some((m) => m.interestStatus === undefined);
        if (!needsStatus) return feed;

        const [sentInterests, receivedInterests] = await Promise.all([
            interestsApi.getSentInterests({ page: 1, limit: 100 }).catch((): Interest[] => []),
            interestsApi.getReceivedInterests({ page: 1, limit: 100 }).catch((): Interest[] => []),
        ]);
        if (sentInterests.length === 0 && receivedInterests.length === 0) return feed;

        const sentStatusByUserId = new Map<string, string>();
        for (const interest of sentInterests) {
            const receiverId = interest.receiverId ?? interest.receiver?.id;
            if (receiverId) {
                sentStatusByUserId.set(
                    receiverId,
                    String(interest.status).toUpperCase() === 'ACCEPTED' ? 'ACCEPTED' : 'SENT',
                );
            }
        }
        const receivedStatusByUserId = new Map<string, string>();
        for (const interest of receivedInterests) {
            const senderId = interest.senderId ?? interest.sender?.id;
            if (senderId) {
                receivedStatusByUserId.set(
                    senderId,
                    String(interest.status).toUpperCase() === 'ACCEPTED' ? 'ACCEPTED' : 'RECEIVED',
                );
            }
        }

        return {
            ...feed,
            matches: feed.matches.map((profile) => {
                if (profile.interestStatus !== undefined) return profile;
                const interestStatus =
                    sentStatusByUserId.get(profile.id) ?? receivedStatusByUserId.get(profile.id);
                return interestStatus ? { ...profile, interestStatus } : profile;
            }),
        };
    },

    async getFavorites(): Promise<ProfileSummary[]> {
        const response = await apiClient.get<unknown>(API_ENDPOINTS.PROFILE.SAVED);
        const raw = extractApiData(response.data) as Record<string, unknown>;
        const items = Array.isArray(raw) ? raw : (raw.items as Record<string, unknown>[] | undefined) ?? [];
        return items.flatMap((item) => {
            try { return [mapRawProfile(item)]; } catch { return []; }
        });
    },

    async setFavorite(profileId: string, favorite: boolean): Promise<void> {
        if (favorite) {
            await apiClient.post(API_ENDPOINTS.PROFILE.SAVED, { userId: profileId });
        } else {
            await apiClient.delete(API_ENDPOINTS.PROFILE.SAVED_BY_ID(profileId));
        }
    },
};
