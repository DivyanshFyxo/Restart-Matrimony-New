import { useProfilePhotos } from "@/hooks/useProfilePhotos";

import { PhotoWall, type PhotoIdea } from "./PhotoWall";

type PhotosStepProps = {
  photos: string[];
  profilePhoto?: string;
  onPhotosChange: (photos: string[]) => void;
  onProfilePhotoChange: (uri: string) => void;
};

const IDEAS: readonly PhotoIdea[] = [
  { icon: "id-card", label: "Main photo" },
  { icon: "height", label: "Full length" },
  { icon: "horizon", label: "Travel" },
  { icon: "interests", label: "Hobby" },
  { icon: "family", label: "Family" },
  { icon: "people", label: "Friends" },
];

/** Edits the main photo and the gallery together. */
export function PhotosStep({
  photos,
  profilePhoto,
  onPhotosChange,
  onProfilePhotoChange,
}: PhotosStepProps) {
  const { busy, remaining, pickFromGallery, takePhoto, removePhoto } =
    useProfilePhotos({
      photos,
      profilePhoto,
      onPhotosChange,
      onProfilePhotoChange,
    });

  // The main photo is the profile photo, even when it is not part of the gallery list.
  const mainPhoto = profilePhoto || photos[0];
  const wall = mainPhoto
    ? [mainPhoto, ...photos.filter((uri) => uri !== mainPhoto)]
    : [];

  return (
    <PhotoWall
      hint={
        wall.length > 1
          ? "Tap the star to choose your main photo."
          : "Your main photo is the first thing people see."
      }
      photos={wall}
      total={wall.length + remaining}
      ideas={IDEAS}
      busy={busy}
      onAdd={() => void pickFromGallery()}
      onTakePhoto={() => void takePhoto()}
      onRemove={removePhoto}
      onMakeMain={onProfilePhotoChange}
    />
  );
}
