import * as ImagePicker from 'expo-image-picker';
import { useCallback, useState } from 'react';
import { Alert, Linking, Platform } from 'react-native';

import { MAX_GALLERY_PHOTOS } from '@/schemas/editProfile';
import { showPhotoError } from '@/store/photoErrorStore';
import {
  ORIGINAL_IMAGE_OPTIONS,
  validateImage,
  type ImageValidationError,
} from '@/utils/imageValidation';
import { notify } from '@/utils/notify';
import { persistPickedPhoto, removePersistedPhoto } from '@/utils/profilePhotos';

type UseProfilePhotosOptions = {
  photos: string[];
  profilePhoto?: string;
  onPhotosChange: (photos: string[]) => void;
  onProfilePhotoChange: (uri: string) => void;
};

/** Handles permissions, gallery picking, camera capture and photo removal. */
export function useProfilePhotos({
  photos,
  profilePhoto,
  onPhotosChange,
  onProfilePhotoChange,
}: UseProfilePhotosOptions) {
  const [busy, setBusy] = useState(false);
  // A profile photo returned outside the gallery list still counts toward the limit.
  const separateMainPhoto = Boolean(profilePhoto && !photos.includes(profilePhoto));
  const remaining = Math.max(
    0,
    MAX_GALLERY_PHOTOS - photos.length - (separateMainPhoto ? 1 : 0),
  );

  const requestPermission = useCallback(async (kind: 'camera' | 'library') => {
    if (Platform.OS === 'web') return true;
    const result =
      kind === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (result.granted) return true;

    Alert.alert(
      kind === 'camera' ? 'Camera access needed' : 'Photo library access needed',
      kind === 'camera'
        ? 'Allow camera access to take a new profile photo.'
        : 'Allow photo library access to choose your photos.',
      [
        { text: 'Not now', style: 'cancel' },
        {
          text: 'Open Settings',
          onPress: () => {
            void Linking.openSettings();
          },
        },
      ],
    );
    return false;
  }, []);

  const appendAssets = useCallback(
    async (assets: ImagePicker.ImagePickerAsset[]) => {
      const next = [...photos];
      const rejected: ImageValidationError[] = [];
      const maxGalleryPhotos = MAX_GALLERY_PHOTOS - (separateMainPhoto ? 1 : 0);
      for (const asset of assets) {
        if (next.length >= maxGalleryPhotos) break;
        const invalid = validateImage(asset);
        if (invalid) {
          rejected.push(invalid);
          continue;
        }
        const uri = await persistPickedPhoto(asset.uri);
        if (uri && !next.includes(uri)) next.push(uri);
      }
      const firstRejected = rejected[0];
      if (firstRejected) {
        // Valid photos from the same selection are still added below.
        const messages = [...new Set(rejected.map((error) => error.message))];
        showPhotoError({
          title:
            assets.length === 1
              ? firstRejected.title
              : `${rejected.length} of ${assets.length} photos not added`,
          message: messages.join('\n'),
        });
      }
      if (next.length === photos.length) {
        if (firstRejected) return;
        notify('No new photos added', 'Those photos are already in your gallery.');
        return;
      }
      onPhotosChange(next);
      const cover = next.find((uri) => Boolean(uri));
      // Only choose a default profile photo when one is not set yet. Adding
      // gallery photos must never replace the user's current main photo.
      if (cover && !profilePhoto) onProfilePhotoChange(cover);
    },
    [onPhotosChange, onProfilePhotoChange, photos, profilePhoto, separateMainPhoto],
  );

  const pickFromGallery = useCallback(async () => {
    if (busy) return;
    if (remaining === 0) {
      notify('Gallery is full', `You can add up to ${MAX_GALLERY_PHOTOS} photos.`);
      return;
    }
    if (!(await requestPermission('library'))) return;

    setBusy(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        ...ORIGINAL_IMAGE_OPTIONS,
        selectionLimit: remaining,
      });
      if (!result.canceled) await appendAssets(result.assets);
    } catch {
      notify('Could not open gallery', 'Please try again in a moment.');
    } finally {
      setBusy(false);
    }
  }, [appendAssets, busy, remaining, requestPermission]);

  const takePhoto = useCallback(async () => {
    if (busy) return;
    if (remaining === 0) {
      notify('Gallery is full', `Remove a photo before taking another.`);
      return;
    }
    if (!(await requestPermission('camera'))) return;

    setBusy(true);
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.85,
        allowsEditing: true,
        aspect: [1, 1],
      });
      if (!result.canceled) await appendAssets(result.assets);
    } catch {
      notify('Could not open camera', 'Please try again in a moment.');
    } finally {
      setBusy(false);
    }
  }, [appendAssets, busy, remaining, requestPermission]);

  const removePhoto = useCallback(
    (uri: string) => {
      const next = photos.filter((item) => item !== uri);
      onPhotosChange(next);
      void removePersistedPhoto(uri);
      if (profilePhoto === uri) onProfilePhotoChange(next[0] ?? '');
    },
    [onPhotosChange, photos, onProfilePhotoChange, profilePhoto],
  );

  return { busy, remaining, pickFromGallery, takePhoto, removePhoto };
}
