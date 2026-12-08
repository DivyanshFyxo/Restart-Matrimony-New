import type { MyProfileResponse } from '@/api/profile/api/profile.type';
import type { EditProfileDraft } from '@/schemas/editProfile';

function asString(value: unknown): string {
    return typeof value === 'string' ? value : '';
}

function asStringArray(value: unknown): string[] {
    if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string');
    return [];
}

function normalizeOptionValue(value: unknown): string {
    if (typeof value !== 'string') return '';
    return value.trim();
}

function toDisplayDob(value: unknown): string {
    if (typeof value !== 'string' || !value.trim()) return '';
    const trimmed = value.trim();
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(trimmed)) return trimmed;

    const iso = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;

    const date = new Date(trimmed);
    if (Number.isNaN(date.getTime())) return '';
    const dd = String(date.getUTCDate()).padStart(2, '0');
    const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
    const yyyy = date.getUTCFullYear();
    return `${dd}/${mm}/${yyyy}`;
}

/**
 * Map API profile data to the flat edit-profile draft shape.
 * Only sets keys when the profile has a meaningful value.
 */
export function profileToDraft(profile: MyProfileResponse): Partial<EditProfileDraft> {
    const fullName = [asString(profile.firstName), asString(profile.lastName)]
        .filter(Boolean)
        .join(' ')
        .trim() || asString(profile.name);

    const about = asString(profile.about) || asString(profile.bio);
    const interests = asStringArray(profile.interests);

    const draft: Partial<EditProfileDraft> = {};

    const set = (key: keyof EditProfileDraft | string, value: unknown) => {
        if (typeof value === 'string') {
            const trimmed = value.trim();
            if (trimmed) draft[key] = trimmed;
            return;
        }
        if (Array.isArray(value)) {
            if (value.length > 0) draft[key] = value;
        }
    };

    set('fullName', fullName);
    set('dob', toDisplayDob(profile.dateOfBirth));
    set('phone', profile.phoneNumber);
    set('state', profile.state);
    set('city', profile.city);
    set('about', about);
    set('shortIntro', about);
    set('interests', interests);

    set('height', profile.height);
    set('maritalStatus', profile.maritalStatus);
    set('relationship', profile.maritalStatus);
    set('drinkingSmoking', profile.drinkingSmoking);
    set('language', profile.motherTongue);
    set('starSign', profile.starSign);
    set('pets', profile.pets);

    set('religion', profile.religion);
    set('caste', profile.caste);
    set('subCaste', profile.subCaste);
    set('dosham', profile.dosham);

    set('childrenCount', profile.childrenCount !== undefined ? String(profile.childrenCount) : '');
    set('childrenLivingWith', profile.childrenLivingWith);
    set('familyType', profile.familyType);
    set('familyStatus', profile.familyStatus);
    set('disability', profile.disability);

    set('education', profile.education);
    set('employedIn', profile.employedIn);
    set('occupation', profile.occupation);
    set('annualIncome', profile.annualIncome);
    set('workCity', profile.workCity);
    set('workState', profile.workState);

    set('diet', profile.diet);
    set('smoke', profile.smoke);
    set('drink', profile.drink);
    set('gender', normalizeOptionValue(profile.gender));
    set('iAm', normalizeOptionValue(profile.gender));

    // Keep photos if present (edit profile photo step can use this)
    set('photos', asStringArray(profile.photos));
    set('profilePhoto', profile.profilePhoto);

    return draft;
}
