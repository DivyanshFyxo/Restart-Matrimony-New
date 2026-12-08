import { useCallback, useEffect, useRef, useState } from 'react';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import Animated, { FadeIn } from 'react-native-reanimated';

import { EditProfileShell, PhotosStep } from '@/components/editProfile';
import { profileFeatureApi } from '@/api/profile/api/profile.api';
import { useMyProfile } from '@/api/profile/hooks/useProfile';
import { queryKeys } from '@/hooks/queries/queryKeys';
import { PROFILE_STEPS, INITIAL_DRAFT } from '@/schemas/editProfile';
import { useProfileStore } from '@/store/profileStore';
import { successNotificationHaptic } from '@/utils/haptic';
import { notify } from '@/utils/notify';

const STEP = PROFILE_STEPS.find((s) => s.id === 'photos')!;
const STEP_INDEX = PROFILE_STEPS.findIndex((s) => s.id === 'photos');
const TOTAL = PROFILE_STEPS.length;

const isRemote = (uri: string) => /^https?:\/\//i.test(uri);

export default function PhotosStepScreen() {
  const savedDraft = useProfileStore((s) => s.savedDraft);
  const saveDraft = useProfileStore((s) => s.saveDraft);
  const queryClient = useQueryClient();
  const { data: myProfile } = useMyProfile();
  const hydratedRef = useRef(false);

  const [photos, setPhotos] = useState<string[]>(
    Array.isArray(savedDraft?.galleryPhotos) ? (savedDraft!.galleryPhotos as string[]) : [],
  );
  const [profilePhoto, setProfilePhoto] = useState<string>(
    typeof savedDraft?.profilePhoto === 'string' ? savedDraft!.profilePhoto as string : '',
  );
  const [photoReferences, setPhotoReferences] = useState<Record<string, string | number>>(() => {
    const refs = Array.isArray(savedDraft?.galleryPictureReferences)
      ? savedDraft.galleryPictureReferences as string[]
      : [];
    return Object.fromEntries(photos.map((uri, index) => [uri, refs[index] ?? uri]));
  });
  const [profilePhotoReference, setProfilePhotoReference] = useState<string | number>(
    (typeof savedDraft?.profilePhotoReference === 'string' ? savedDraft.profilePhotoReference : '') || '',
  );
  const [saving, setSaving] = useState(false);
  const changedByUserRef = useRef(false);

  useEffect(() => {
    if (!myProfile || hydratedRef.current) return;
    hydratedRef.current = true;
    if (!changedByUserRef.current && Array.isArray(myProfile.photos) && myProfile.photos.length > 0) {
      setPhotos(myProfile.photos);
      setPhotoReferences(Object.fromEntries(myProfile.photos.map((uri, index) => [
        uri,
        myProfile.galleryPictureReferences?.[index] ?? uri,
      ])));
    }
    if (!changedByUserRef.current && typeof myProfile.profilePhoto === 'string') {
      setProfilePhoto(myProfile.profilePhoto);
      setProfilePhotoReference(myProfile.profilePhotoReference ?? myProfile.profilePhoto);
    }
  }, [myProfile]);

  const changePhotos = useCallback((next: string[]) => {
    changedByUserRef.current = true;
    setPhotos(next);
  }, []);

  const changeProfilePhoto = useCallback((next: string) => {
    changedByUserRef.current = true;
    setProfilePhoto(next);
  }, []);

  const handleSave = useCallback(async () => {
    setSaving(true);
    try {
      const pending = photos.filter((uri) => uri && !isRemote(uri));
      const uploaded = new Map<string, { url: string; fileId?: string | number }>();

      for (const uri of pending) {
        try {
          const result = await profileFeatureApi.uploadPhoto(uri);
          if (result.url) uploaded.set(uri, result);
          else throw new Error('The upload finished without returning a photo URL.');
        } catch (error) {
          throw new Error(error instanceof Error ? error.message : 'Could not upload your photo. Please try again.');
        }
      }

      const finalPhotos = photos.map((uri) => uploaded.get(uri)?.url ?? uri);
      const photoIds = photos.map((uri) =>
        uploaded.get(uri)?.fileId ?? photoReferences[uri] ?? uploaded.get(uri)?.url ?? uri,
      );
      const finalCover = (profilePhoto && uploaded.get(profilePhoto)?.url) || profilePhoto;
      const coverId = profilePhoto
        ? uploaded.get(profilePhoto)?.fileId ?? photoReferences[profilePhoto] ?? profilePhotoReference ?? profilePhoto
        : undefined;
      const nextReferences = Object.fromEntries(finalPhotos.map((uri, index) => [uri, photoIds[index] ?? uri]));
      const finalCoverReference = coverId ?? '';

      // Keep the server references if saving the profile fails, so retrying does
      // not upload the same photos again or send their display-only CDN URLs.
      setPhotos(finalPhotos);
      setProfilePhoto(finalCover);
      setPhotoReferences(nextReferences);
      setProfilePhotoReference(finalCoverReference);
      saveDraft({
        ...(savedDraft ?? INITIAL_DRAFT),
        galleryPhotos: finalPhotos,
        galleryPictureReferences: photoIds.map(String),
        profilePhoto: finalCover,
        profilePhotoReference: String(finalCoverReference),
      });

      await profileFeatureApi.updateMyProfile({
        displayPicture: finalCoverReference || undefined,
        galleryPictures: photoIds,
      });

      await queryClient.invalidateQueries({ queryKey: queryKeys.profile.me() });

      successNotificationHaptic();
      router.push('/edit-profile/preferences');
    } catch (error) {
      notify('Could not save photos', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setSaving(false);
    }
  }, [photos, profilePhoto, profilePhotoReference, photoReferences, queryClient, saveDraft, savedDraft]);

  return (
    <EditProfileShell
      stepIndex={STEP_INDEX}
      totalSteps={TOTAL}
      icon={STEP.icon}
      title={STEP.title}
      subtitle={STEP.subtitle}
      nextLabel="Save & Continue"
      nextLoading={saving}
      onBack={() => router.back()}
      onCancel={() => router.back()}
      onSkip={() => router.push('/edit-profile/preferences')}
      onNext={() => void handleSave()}
    >
      <Animated.View entering={FadeIn.duration(220)}>
        <PhotosStep
          photos={photos}
          profilePhoto={profilePhoto || undefined}
          onPhotosChange={changePhotos}
          onProfilePhotoChange={changeProfilePhoto}
        />
      </Animated.View>
    </EditProfileShell>
  );
}
