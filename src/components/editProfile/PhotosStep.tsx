import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { useMemo, useState } from "react";
import { Platform, Pressable, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { useProfilePhotos } from "@/hooks/useProfilePhotos";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic, successNotificationHaptic } from "@/utils/haptic";
import { getLocalImageSizeLabel, IMAGE_RULES_HINT } from "@/utils/imageValidation";
import { MAX_PHOTOS } from "@/utils/profile";

type PhotosStepProps = {
  photos: string[];
  profilePhoto?: string;
  error?: string;
  onPhotosChange: (photos: string[]) => void;
  onProfilePhotoChange: (uri: string) => void;
};

const COLUMNS = 3;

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

  // Read from disk only when the photos change, not on every render.
  const sizeLabels = useMemo(
    () => new Map(photos.map((uri) => [uri, getLocalImageSizeLabel(uri)])),
    [photos],
  );

  const [gridWidth, setGridWidth] = useState(0);
  const gap = spacing.sm;
  const tile =
    gridWidth > 0 ? Math.floor((gridWidth - gap * (COLUMNS - 1)) / COLUMNS) : 0;
  const bigTile = tile * 2 + gap;

  const hasPhotos = photos.length > 0;
  const canAddMore = remaining > 0;

  // The main photo is always shown in the large slot.
  const mainPhoto =
    profilePhoto && photos.includes(profilePhoto) ? profilePhoto : photos[0];
  const otherPhotos = photos.filter((uri) => uri !== mainPhoto);

  // Six fixed slots: [main, ...others, ...empty]
  const slots: (string | undefined)[] = [
    mainPhoto,
    ...otherPhotos,
    ...Array.from({ length: MAX_PHOTOS }, () => undefined),
  ].slice(0, MAX_PHOTOS);
  const firstEmpty = slots.findIndex((s) => !s);

  /* ---------- Slot renderers ---------- */

  const renderEmptySlot = (slotIndex: number, size: number, big = false) => {
    const isNext = slotIndex === firstEmpty;
    return (
      <Pressable
        key={`empty-${slotIndex}`}
        accessibilityRole="button"
        accessibilityLabel={
          big ? "Add your main photo" : `Add photo ${slotIndex + 1}`
        }
        disabled={busy}
        onPress={() => void pickFromGallery()}
        style={{
          width: big ? bigTile : size,
          height: big ? bigTile : size,
          borderRadius: radii.lg,
          borderWidth: 1.5,
          borderStyle: "dashed",
          borderColor: isNext ? colors.primary : colors.cardBorder,
          backgroundColor: isNext ? colors.primarySoft : colors.card,
          alignItems: "center",
          justifyContent: "center",
          gap: spacing.xxs,
          // opacity: busy ? 0.5 : pressed ? 0.8 : 1,
        }}
      >
        <View
          style={{
            width: ms(big ? 44 : 32),
            height: ms(big ? 44 : 32),
            borderRadius: ms(big ? 22 : 16),
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: isNext ? colors.primary : colors.cardBorder,
          }}
        >
          <Ionicons
            name="add"
            size={ms(big ? 26 : 20)}
            color={isNext ? colors.textInverse : colors.textMuted}
          />
        </View>
        {big ? (
          <>
            <AppText variant="bodyMedium" style={{ fontWeight: "600" }}>
              Main photo
            </AppText>
            <AppText variant="caption" color="textMuted" align="center">
              This is the first photo people see
            </AppText>
          </>
        ) : isNext ? (
          <AppText
            variant="captionMedium"
            color="primary"
            style={{ fontWeight: "600", marginTop: spacing.xxs }}
          >
            Add photo
          </AppText>
        ) : null}
      </Pressable>
    );
  };

  const renderPhotoSlot = (
    uri: string,
    slotIndex: number,
    size: number,
    big = false,
  ) => {
    const isMain = uri === mainPhoto;
    const dim = big ? bigTile : size;
    const sizeLabel = sizeLabels.get(uri);

    return (
      <View
        key={uri}
        style={{
          width: dim,
          height: dim,
          borderRadius: radii.lg,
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
              ? `Main photo${sizeLabel ? `, ${sizeLabel}` : ""}`
              : `Photo ${slotIndex + 1}${sizeLabel ? `, ${sizeLabel}` : ""}. Tap to make it your main photo`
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
            transition={200}
          />

          {isMain ? (
            <>
              <View
                pointerEvents="none"
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  bottom: 0,
                  height: "30%",
                  backgroundColor: "rgba(0,0,0,0.28)",
                }}
              />
              <View
                style={{
                  position: "absolute",
                  left: spacing.sm,
                  bottom: spacing.sm,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 5,
                  paddingHorizontal: spacing.sm + 2,
                  paddingVertical: 4,
                  borderRadius: radii.pill,
                  backgroundColor: colors.primary,
                }}
              >
                <Ionicons
                  name="star"
                  size={ms(11)}
                  color={colors.textInverse}
                />
                <AppText
                  variant="captionMedium"
                  color="textInverse"
                  style={{ fontWeight: "700" }}
                >
                  Main photo
                </AppText>
              </View>
            </>
          ) : (
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                left: spacing.xs,
                bottom: spacing.xs,
                width: ms(24),
                height: ms(24),
                borderRadius: ms(12),
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "rgba(0,0,0,0.5)",
              }}
            >
              <Ionicons name="star-outline" size={ms(13)} color="#fff" />
            </View>
          )}

          {sizeLabel ? (
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                right: spacing.xs,
                bottom: big ? spacing.sm : spacing.xs,
                paddingHorizontal: spacing.xs,
                paddingVertical: 2,
                borderRadius: radii.pill,
                backgroundColor: "rgba(0,0,0,0.6)",
              }}
            >
              <AppText variant="captionMedium" style={{ color: "#fff" }}>
                {sizeLabel}
              </AppText>
            </View>
          ) : null}
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Remove photo ${slotIndex + 1}`}
          disabled={busy}
          onPress={() => {
            selectionHaptic();
            removePhoto(uri);
          }}
          hitSlop={10}
          style={{
            position: "absolute",
            top: spacing.xs,
            right: spacing.xs,
            width: ms(big ? 30 : 26),
            height: ms(big ? 30 : 26),
            borderRadius: ms(big ? 15 : 13),
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "rgba(0,0,0,0.6)",
            borderWidth: 1,
            borderColor: "rgba(255,255,255,0.25)",
          }}
        >
          <Ionicons name="close" size={ms(big ? 17 : 15)} color="#fff" />
        </Pressable>
      </View>
    );
  };

  const renderSlot = (slotIndex: number, big = false) => {
    const uri = slots[slotIndex];
    return uri
      ? renderPhotoSlot(uri, slotIndex, tile, big)
      : renderEmptySlot(slotIndex, tile, big);
  };

  return (
    <View style={{ gap: spacing.xl }}>
      {/* Header */}
      <View style={{ gap: spacing.xs }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <AppText
            variant="h3"
            style={{ fontWeight: "700", letterSpacing: -0.3 }}
          >
            Your photos
          </AppText>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 5,
              paddingHorizontal: spacing.sm + 2,
              paddingVertical: 4,
              borderRadius: radii.pill,
              borderWidth: 1,
              borderColor: error ? colors.danger : "transparent",
              backgroundColor: error ? colors.card : colors.primarySoft,
            }}
          >
            <Ionicons
              name={error ? "alert-circle" : "images"}
              size={ms(12)}
              color={error ? colors.danger : colors.primary}
            />
            <AppText
              variant="captionMedium"
              color={error ? "danger" : "primary"}
              style={{ fontWeight: "600" }}
              accessibilityLiveRegion="polite"
            >
              {error ?? `${photos.length}/${MAX_PHOTOS} added`}
            </AppText>
          </View>
        </View>

        <AppText variant="caption" color="textMuted">
          {hasPhotos
            ? "Tap a small photo to make it your main picture."
            : "Profiles with clear photos get far more responses."}
        </AppText>
        <AppText variant="caption" color="textMuted">
          {IMAGE_RULES_HINT}
        </AppText>
      </View>

      {/* Photos */}
      {!hasPhotos ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add your first photo"
          disabled={busy}
          onPress={() => void pickFromGallery()}
          style={{
            minHeight: ms(200),
            justifyContent: "center",
            borderRadius: radii.xl,
            borderWidth: 1.5,
            borderStyle: "dashed",
            borderColor: error ? colors.danger : colors.primary,
            backgroundColor: colors.primarySoft,
            // opacity: busy ? 0.5 : pressed ? 0.85 : 1,
          }}
        >
          <EmptyState
            compact
            icon="images-outline"
            title="No photos yet"
            message="Add at least one photo so other members can see you."
          />
        </Pressable>
      ) : (
        <View
          onLayout={(e) => setGridWidth(e.nativeEvent.layout.width)}
          style={{ gap }}
        >
          {tile > 0 ? (
            <>
              <View style={{ flexDirection: "row", gap }}>
                {renderSlot(0, true)}
                <View style={{ gap }}>
                  {renderSlot(1)}
                  {renderSlot(2)}
                </View>
              </View>
              <View style={{ flexDirection: "row", gap }}>
                {renderSlot(3)}
                {renderSlot(4)}
                {renderSlot(5)}
              </View>
            </>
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
                size={ms(18)}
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
                size={ms(18)}
                color={colors.primary}
              />
            }
            onPress={() => void takePhoto()}
          />
        ) : null}

        <AppText
          variant="caption"
          color="textMuted"
          align="center"
          style={{ marginTop: spacing.xxs }}
        >
          {canAddMore
            ? `You can add ${remaining} more ${
                remaining === 1 ? "photo" : "photos"
              }. They upload when you save.`
            : `You have reached the ${MAX_PHOTOS} photo limit. Remove one to add another.`}
        </AppText>
      </View>

      {/* Tips */}
    </View>
  );
}
