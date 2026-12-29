import { useProfilePhotos } from "@/hooks/useProfilePhotos";

import { PhotoWall, type PhotoIdea } from "./PhotoWall";

type GalleryGridProps = {
  /** Gallery photos only, never the profile photo. */
  photos: string[];
  /** Not shown here, but it uses one of the photo places. */
  profilePhoto?: string;
  onPhotosChange: (photos: string[]) => void;
};

const IDEAS: readonly PhotoIdea[] = [
  { icon: "height", label: "Full-length photo" },
  { icon: "horizon", label: "Travel" },
  { icon: "interests", label: "Hobby" },
  { icon: "family", label: "Family" },
  { icon: "people", label: "Friends" },
  { icon: "lifestyle", label: "Everyday" },
];

const ignoreProfilePhoto = () => undefined;

/** Edits the gallery photos on their own, without the profile photo. */
export function GalleryGrid({
  photos,
  profilePhoto,
  onPhotosChange,
}: GalleryGridProps) {
  const { busy, remaining, pickFromGallery, takePhoto, removePhoto } =
    useProfilePhotos({
      photos,
      profilePhoto,
      onPhotosChange,
      onProfilePhotoChange: ignoreProfilePhoto,
    });

  return (
    <PhotoWall
      title={photos.length ? "Your photos" : "Show who you are"}
      hint={
        remaining > 0
          ? "Tap a space to add a photo."
          : "All spaces are filled. Remove one to add another."
      }
      photos={photos}
      total={photos.length + remaining}
      ideas={IDEAS}
      busy={busy}
      onAdd={() => void pickFromGallery()}
      onTakePhoto={() => void takePhoto()}
      onRemove={removePhoto}
    />
  );
}
