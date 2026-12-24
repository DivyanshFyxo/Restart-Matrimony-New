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
import { notify } from '@/utils/notify';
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
    if (!changedByUserRef.current && profile.photos?.length) {
      setPhotos(profile.photos);
      setPhotoReferences(
        Object.fromEntries(
          profile.photos.map((uri, index) => [uri, profile.galleryPictureReferences?.[index] ?? uri]),
        ),
      );
    }
    if (!changedByUserRef.current && profile.profilePhoto) {
      setProfilePhoto(profile.profilePhoto);
      setProfilePhotoReference(profile.profilePhotoReference ?? profile.profilePhoto);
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
      const uploaded = new Map<string, { url: string; fileId?: string | number }>();

      for (const uri of pending) {
        try {
          const result = await profileFeatureApi.uploadPhoto(uri);
          if (!result.url) throw new Error('The upload finished without returning a photo URL.');
          uploaded.set(uri, result);
        } catch (error) {
          throw new Error(error instanceof Error ? error.message : 'Could not upload your photo. Please try again.');
        }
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
      if (target) router.replace(`/edit-profile/${target}`);
      else router.dismissTo('/(tabs)/profile');
    } catch (error) {
      notify('Could not save photos', error instanceof Error ? error.message : 'Please try again.');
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
        else router.replace(`/edit-profile/${target}`);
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
