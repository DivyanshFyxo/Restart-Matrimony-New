import { useCallback, useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";

import { profileFeatureApi } from "@/api/profile/api/profile.api";
import { useMyProfile } from "@/api/profile/hooks/useProfile";
import { PhotosStep, UpdateProfileShell } from "@/components/editProfile";
import { queryKeys } from "@/hooks/queries/queryKeys";
import { useAppTheme } from "@/theme/useAppTheme";
import { successNotificationHaptic } from "@/utils/haptic";
import { assertValidImages } from "@/utils/imageValidation";
import { showPhotoUploadError } from "@/utils/photoUploadError";

const isRemote = (uri: string) => /^https?:\/\//i.test(uri);

export default function Gallery() {
  const { spacing } = useAppTheme();
  const queryClient = useQueryClient();
  const { data: profile } = useMyProfile();

  const [photos, setPhotos] = useState<string[]>([]);
  const [profilePhoto, setProfilePhoto] = useState("");
  const [photoReferences, setPhotoReferences] = useState<
    Record<string, string | number>
  >({});
  const [profilePhotoReference, setProfilePhotoReference] = useState<
    string | number
  >("");
  const [saving, setSaving] = useState(false);

  const hydratedRef = useRef(false);
  const changedByUserRef = useRef(false);
  useEffect(() => {
    if (!profile || hydratedRef.current) return;
    hydratedRef.current = true;
    if (!changedByUserRef.current && profile.photos?.length) {
      setPhotos(profile.photos);
      setPhotoReferences(
        Object.fromEntries(
          profile.photos.map((uri, index) => [
            uri,
            profile.galleryPictureReferences?.[index] ?? uri,
          ]),
        ),
      );
    }
    if (!changedByUserRef.current && profile.profilePhoto) {
      setProfilePhoto(profile.profilePhoto);
      setProfilePhotoReference(
        profile.profilePhotoReference ?? profile.profilePhoto,
      );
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

  const handleSave = async () => {
    setSaving(true);
    try {
      const pending = photos.filter((uri) => uri && !isRemote(uri));
      assertValidImages(pending);
      const uploaded = new Map<
        string,
        { url: string; fileId?: string | number }
      >();

      for (const uri of pending) {
        const result = await profileFeatureApi.uploadPhoto(uri);
        if (!result.url)
          throw new Error(
            "The upload finished without returning a photo URL.",
          );
        uploaded.set(uri, result);
      }

      const finalPhotos = photos.map((uri) => uploaded.get(uri)?.url ?? uri);
      const photoIds = photos.map(
        (uri) =>
          uploaded.get(uri)?.fileId ??
          photoReferences[uri] ??
          uploaded.get(uri)?.url ??
          uri,
      );
      const finalCover =
        (profilePhoto && uploaded.get(profilePhoto)?.url) || profilePhoto;
      const coverId = profilePhoto
        ? (uploaded.get(profilePhoto)?.fileId ??
          photoReferences[profilePhoto] ??
          profilePhotoReference ??
          profilePhoto)
        : undefined;

      setPhotos(finalPhotos);
      setProfilePhoto(finalCover);
      setPhotoReferences(
        Object.fromEntries(
          finalPhotos.map((uri, index) => [uri, photoIds[index] ?? uri]),
        ),
      );
      setProfilePhotoReference(coverId ?? "");

      await profileFeatureApi.updateMyProfile({
        displayPicture: coverId || undefined,
        galleryPictures: photoIds,
      });

      await queryClient.invalidateQueries({ queryKey: queryKeys.profile.me() });
      successNotificationHaptic();

      if (router.canGoBack()) router.back();
      else router.replace("/(tabs)/profile");
    } catch (error) {
      showPhotoUploadError("Could not save photos", error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <UpdateProfileShell
      title="Gallery"
      nextLoading={saving}
      onCancel={() => router.back()}
      onSubmit={() => void handleSave()}
    >
      <View style={{ gap: spacing.xl }}>
        <PhotosStep
          photos={photos}
          profilePhoto={profilePhoto || undefined}
          onPhotosChange={changePhotos}
          onProfilePhotoChange={changeProfilePhoto}
        />
      </View>
    </UpdateProfileShell>
  );
}
