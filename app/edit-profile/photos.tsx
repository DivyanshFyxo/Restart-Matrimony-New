import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';

import { profileFeatureApi } from '@/api/profile/api/profile.api';
import { useMyProfile } from '@/api/profile/hooks/useProfile';
import { EditProfileShell, PhotosStep } from '@/components/editProfile';
import { queryKeys } from '@/hooks/queries/queryKeys';
import { useAppTheme } from '@/theme/useAppTheme';
import { successNotificationHaptic } from '@/utils/haptic';
import { assertValidImages } from '@/utils/imageValidation';
import { showPhotoUploadError } from '@/utils/photoUploadError';
import type { ProfileSectionId } from '@/utils/profileStrength';

const isRemote = (uri: string) => /^https?:\/\//i.test(uri);

export default function PhotosStepScreen() {
  const { spacing } = useAppTheme();
  const queryClient = useQueryClient();
  const { data: profile } = useMyProfile();

  // Every field of this step, declared explicitly on this page.
  const [photos, setPhotos] = useState<string[]>([]);
  const [profilePhoto, setProfilePhoto] = useState('');
  const [photoReferences, setPhotoReferences] = useState<Record<string, string | number>>({});
  const [profilePhotoReference, setProfilePhotoReference] = useState<string | number>('');
  const [saving, setSaving] = useState(false);

  // Prefill every field from the profile API as soon as it loads.
  const hydratedRef = useRef(false);
  const changedByUserRef = useRef(false);
  useEffect(() => {
    if (!profile || hydratedRef.current) return;
    hydratedRef.current = true;
    if (!changedByUserRef.current) {
      const gallery = profile.photos ?? [];
      const mainPhoto = profile.profilePhoto;
      // Keep the profile photo in the same list so it has a slot, stays out of
      // the gallery grid, and returns to the gallery when another photo is
      // picked as the main photo.
      const allPhotos =
        mainPhoto && !gallery.includes(mainPhoto) ? [mainPhoto, ...gallery] : gallery;
      if (allPhotos.length) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- prefill form once when profile loads
        setPhotos(allPhotos);
        const references: Record<string, string | number> = Object.fromEntries(
          gallery.map((uri, index) => [
            uri,
            profile.galleryPictureReferences?.[index] ?? uri,
          ]),
        );
        if (mainPhoto && !gallery.includes(mainPhoto)) {
          references[mainPhoto] = profile.profilePhotoReference ?? mainPhoto;
        }
        setPhotoReferences(references);
      }
      if (mainPhoto) {
        setProfilePhoto(mainPhoto);
        setProfilePhotoReference(profile.profilePhotoReference ?? mainPhoto);
      }
    }
  }, [profile]);

  const changePhotos = useCallback((next: string[]) => {
    changedByUserRef.current = true;
    setPhotos(next);
  }, []);

  const changeProfilePhoto = useCallback((next: string) => {
    changedByUserRef.current = true;
    setProfilePhoto(next);
  }, []);

  /** Saves, then opens `target` or returns to the profile. */
  const handleSave = async (target?: ProfileSectionId) => {
    setSaving(true);
    try {
      const pending = photos.filter((uri) => uri && !isRemote(uri));
      assertValidImages(pending);
      const uploaded = new Map<string, { url: string; fileId?: string | number }>();

      for (const uri of pending) {
        const result = await profileFeatureApi.uploadPhoto(uri);
        if (!result.url) throw new Error('The upload finished without returning a photo URL.');
        uploaded.set(uri, result);
      }

      const finalPhotos = photos.map((uri) => uploaded.get(uri)?.url ?? uri);
      const photoIds = photos.map(
        (uri) => uploaded.get(uri)?.fileId ?? photoReferences[uri] ?? uploaded.get(uri)?.url ?? uri,
      );
      const finalCover = (profilePhoto && uploaded.get(profilePhoto)?.url) || profilePhoto;
      const coverId = profilePhoto
        ? (uploaded.get(profilePhoto)?.fileId ?? photoReferences[profilePhoto] ?? profilePhotoReference ?? profilePhoto)
        : undefined;

      // Keep the server references if saving fails, so a retry does not re-upload.
      setPhotos(finalPhotos);
      setProfilePhoto(finalCover);
      setPhotoReferences(Object.fromEntries(finalPhotos.map((uri, index) => [uri, photoIds[index] ?? uri])));
      setProfilePhotoReference(coverId ?? '');

      await profileFeatureApi.updateMyProfile({
        displayPicture: coverId || undefined,
        galleryPictures: photoIds,
      });

      await queryClient.invalidateQueries({ queryKey: queryKeys.profile.me() });
      successNotificationHaptic();
      if (target) router.push(`/edit-profile/${target}`);
      else router.dismissTo('/(tabs)/profile');
    } catch (error) {
      showPhotoUploadError('Could not save photos', error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <EditProfileShell
      section="photos"
      nextLabel="Save Profile"
      nextLoading={saving}
      onSelectSection={(target) => {
        // Keep photo changes when jumping between steps.
        if (changedByUserRef.current) void handleSave(target);
        else router.push(`/edit-profile/${target}`);
      }}
      onNext={() => void handleSave()}
    >
      <View style={{ gap: spacing.xl }}>
        <PhotosStep
          photos={photos}
          profilePhoto={profilePhoto || undefined}
          onPhotosChange={changePhotos}
          onProfilePhotoChange={changeProfilePhoto}
        />
      </View>
    </EditProfileShell>
  );
}
