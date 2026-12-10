import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { useState } from "react";
import { Platform, Pressable, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { useProfilePhotos } from "@/hooks/useProfilePhotos";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic, successNotificationHaptic } from "@/utils/haptic";

type PhotosStepProps = {
  photos: string[];
  profilePhoto?: string;
  error?: string;
  onPhotosChange: (photos: string[]) => void;
  onProfilePhotoChange: (uri: string) => void;
};

const MAX_PHOTOS = 6;
const COLUMNS = 3;

/** Gallery/camera flow: pick, capture, choose the main photo, remove. */
export function PhotosStep({
  photos,
  profilePhoto,
  error,
  onPhotosChange,
  onProfilePhotoChange,
}: PhotosStepProps) {
  const { colors, spacing, radii, ms } = useAppTheme();
  const { busy, remaining, pickFromGallery, takePhoto, removePhoto } =
    useProfilePhotos({
      photos,
      profilePhoto,
      onPhotosChange,
      onProfilePhotoChange,
    });

  // Measure the grid so every tile is an exact square with equal gaps.
  const [gridWidth, setGridWidth] = useState(0);
  const gap = spacing.sm;
  const tileSize =
    gridWidth > 0 ? Math.floor((gridWidth - gap * (COLUMNS - 1)) / COLUMNS) : 0;

  const hasPhotos = photos.length > 0;
  const canAddMore = remaining > 0;

  return (
    <View style={{ gap: spacing.xl }}>
      {/* Section header */}
      <View style={{ gap: spacing.xxs }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <AppText variant="h3" style={{ fontWeight: "600" }}>
            Your photos
          </AppText>
          <AppText
            variant="captionMedium"
            color={error ? "danger" : "textMuted"}
            accessibilityLiveRegion="polite"
          >
            {error ?? `${photos.length}/${MAX_PHOTOS} added`}
          </AppText>
        </View>
        <AppText variant="caption" color="textMuted">
          {hasPhotos
            ? "Tap a photo to make it your main picture."
            : "Clear, well-lit photos of your face get the most responses."}
        </AppText>
      </View>

      {/* Grid / empty state */}
      {!hasPhotos ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add your first photo"
          disabled={busy}
          onPress={() => void pickFromGallery()}
          style={({ pressed }) => ({
            minHeight: ms(176),
            justifyContent: "center",
            borderRadius: radii.lg,
            borderWidth: 1.5,
            borderStyle: "dashed",
            borderColor: colors.cardBorder,
            backgroundColor: colors.card,
            opacity: busy ? 0.5 : pressed ? 0.85 : 1,
          })}
        >
          <EmptyState
            compact
            icon="image-outline"
            title="No photos yet"
            message="Add at least one photo so other members can see you."
          />
        </Pressable>
      ) : (
        <View
          onLayout={(e) => setGridWidth(e.nativeEvent.layout.width)}
          style={{ flexDirection: "row", flexWrap: "wrap", gap }}
        >
          {tileSize > 0 &&
            photos.map((uri, index) => {
              const isMain = uri === profilePhoto;

              return (
                <View
                  key={`${uri}-${index}`}
                  style={{
                    width: tileSize,
                    height: tileSize,
                    borderRadius: radii.md,
                    overflow: "hidden",
                    borderWidth: isMain ? 2.5 : 1,
                    borderColor: isMain ? colors.primary : colors.cardBorder,
                    backgroundColor: colors.card,
                  }}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={
                      isMain
                        ? `Photo ${index + 1}, current main photo`
                        : `Set photo ${index + 1} as main photo`
                    }
                    accessibilityState={{ selected: isMain }}
                    onPress={() => {
                      if (isMain) return;
                      successNotificationHaptic();
                      onProfilePhotoChange(uri);
                    }}
                    style={{ flex: 1 }}
                  >
                    <Image
                      source={{ uri }}
                      contentFit="cover"
                      style={{ flex: 1 }}
                      transition={180}
                    />

                    {isMain ? (
                      <View
                        style={{
                          position: "absolute",
                          bottom: spacing.xs,
                          left: spacing.xs,
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 4,
                          paddingHorizontal: spacing.xs + 2,
                          paddingVertical: 2,
                          borderRadius: radii.pill,
                          backgroundColor: colors.primary,
                        }}
                      >
                        <Ionicons
                          name="star"
                          size={ms(10)}
                          color={colors.textInverse}
                        />
                        <AppText variant="captionMedium" color="textInverse">
                          Main
                        </AppText>
                      </View>
                    ) : null}
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove photo ${index + 1}`}
                    disabled={busy}
                    onPress={() => {
                      selectionHaptic();
                      removePhoto(uri);
                    }}
                    hitSlop={8}
                    style={{
                      position: "absolute",
                      top: spacing.xs,
                      right: spacing.xs,
                      width: ms(24),
                      height: ms(24),
                      borderRadius: ms(12),
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: "rgba(0,0,0,0.6)",
                    }}
                  >
                    <Ionicons name="close" size={ms(14)} color="#fff" />
                  </Pressable>
                </View>
              );
            })}

          {tileSize > 0 && canAddMore ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add another photo"
              onPress={() => void pickFromGallery()}
              disabled={busy}
              style={({ pressed }) => ({
                width: tileSize,
                height: tileSize,
                borderRadius: radii.md,
                borderWidth: 1.5,
                borderStyle: "dashed",
                borderColor: colors.cardBorder,
                backgroundColor: colors.card,
                alignItems: "center",
                justifyContent: "center",
                opacity: busy ? 0.5 : pressed ? 0.8 : 1,
              })}
            >
              <Ionicons
                name="add-circle-outline"
                size={ms(26)}
                color={colors.primary}
              />
              <AppText
                variant="caption"
                color="textMuted"
                style={{ marginTop: spacing.xxs }}
              >
                Add
              </AppText>
            </Pressable>
          ) : null}
        </View>
      )}

      {/* Actions */}
      <View style={{ gap: spacing.sm }}>
        {canAddMore ? (
          <Button
            title="Choose from gallery"
            variant="primary"
            size="md"
            shape="pill"
            loading={busy}
            disabled={busy}
            leftIcon={
              <Ionicons
                name="images-outline"
                size={ms(16)}
                color={colors.textInverse}
              />
            }
            onPress={() => void pickFromGallery()}
          />
        ) : null}

        {canAddMore && Platform.OS !== "web" ? (
          <Button
            title="Take a photo"
            variant="surface"
            size="md"
            shape="pill"
            disabled={busy}
            leftIcon={
              <Ionicons
                name="camera-outline"
                size={ms(16)}
                color={colors.primary}
              />
            }
            onPress={() => void takePhoto()}
          />
        ) : null}

        <AppText variant="caption" color="textMuted" align="center">
          {canAddMore
            ? `You can add ${remaining} more ${remaining === 1 ? "photo" : "photos"}. Photos are saved on this device.`
            : "You have reached the 6 photo limit. Remove one to add another."}
        </AppText>
      </View>
    </View>
  );
}
