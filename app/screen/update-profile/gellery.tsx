import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { profileFeatureApi } from "@/api/profile/api/profile.api";
import { useMyProfile } from "@/api/profile/hooks/useProfile";
import { GalleryGrid, UpdateProfileShell } from "@/components/editProfile";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { queryKeys } from "@/hooks/queries/queryKeys";
import { useAppTheme } from "@/theme/useAppTheme";
import { successNotificationHaptic } from "@/utils/haptic";
import { assertValidImages } from "@/utils/imageValidation";
import { showPhotoUploadError } from "@/utils/photoUploadError";

const isRemote = (uri: string) => /^https?:\/\//i.test(uri);

type Reference = string | number;

/** Edits the gallery photos. The profile photo is neither shown nor changed. */
export default function Gallery() {
  const { spacing, radii, ms } = useAppTheme();
  const queryClient = useQueryClient();
  const { data: profile, isError, refetch } = useMyProfile();

  const profilePhoto = profile?.profilePhoto;
  const savedPhotos = profile?.photos ?? [];
  const savedGallery = savedPhotos.filter((uri) => uri !== profilePhoto);

  // null until the user changes something, so the saved gallery shows as is.
  const [draft, setDraft] = useState<string[] | null>(null);
  // Finished uploads by local URI, so a retry after an error does not repeat them.
  const [uploads, setUploads] = useState<Record<string, Reference>>({});
  const [saving, setSaving] = useState(false);

  const photos = draft ?? savedGallery;
  const hasChanges =
    draft !== null &&
    (draft.length !== savedGallery.length ||
      draft.some((uri, index) => uri !== savedGallery[index]));

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/profile");
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const references: Record<string, Reference> = { ...uploads };
      savedPhotos.forEach((uri, index) => {
        references[uri] = profile?.galleryPictureReferences?.[index] ?? uri;
      });

      const pending = photos.filter(
        (uri) => !isRemote(uri) && references[uri] === undefined,
      );
      assertValidImages(pending);
      for (const uri of pending) {
        const result = await profileFeatureApi.uploadPhoto(uri);
        const reference = result.fileId ?? result.url;
        if (!reference)
          throw new Error("The upload finished without returning a photo.");
        references[uri] = reference;
        setUploads((current) => ({ ...current, [uri]: reference }));
      }

      const galleryPictures = photos.map((uri) => references[uri] ?? uri);
      // Some accounts also store the profile photo in the gallery. It is hidden
      // here, so keep it when saving instead of silently deleting it.
      if (profilePhoto && savedPhotos.includes(profilePhoto)) {
        galleryPictures.unshift(references[profilePhoto] ?? profilePhoto);
      }

      await profileFeatureApi.updateMyProfile({
        galleryPictures,
        // Without a profile photo, the first gallery photo becomes it.
        ...(profilePhoto ? {} : { displayPicture: galleryPictures[0] }),
      });

      await queryClient.invalidateQueries({ queryKey: queryKeys.profile.me() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.home.feed() });
      successNotificationHaptic();
      goBack();
    } catch (error) {
      showPhotoUploadError("Could not save photos", error);
    } finally {
      setSaving(false);
    }
  };

  const renderContent = () => {
    if (!profile && isError) {
      return (
        <EmptyState
          fill
          icon="cloud-offline-outline"
          title="Couldn't load your gallery"
          message="Check your connection and try again."
          actionLabel="Try again"
          onAction={() => void refetch()}
        />
      );
    }
    if (!profile) {
      return (
        <View style={{ gap: spacing.lg }}>
          <Skeleton width="60%" height={ms(28)} />
          <Skeleton width="100%" height={ms(300)} radius={radii.xl} />
          <Skeleton width="100%" height={ms(150)} radius={radii.xl} />
        </View>
      );
    }
    return (
      <GalleryGrid
        photos={photos}
        profilePhoto={profilePhoto}
        onPhotosChange={setDraft}
      />
    );
  };

  return (
    <UpdateProfileShell
      title="Gallery"
      submitLabel="Save gallery"
      nextLoading={saving}
      hideFooter={!hasChanges}
      hasChanges={hasChanges}
      onCancel={goBack}
      onSubmit={() => void handleSave()}
    >
      {renderContent()}
    </UpdateProfileShell>
  );
}
