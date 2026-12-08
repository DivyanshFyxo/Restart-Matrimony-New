import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { Platform, Pressable, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { useProfilePhotos } from "@/hooks/useProfilePhotos";
import { useAppTheme } from "@/theme/useAppTheme";
import { successNotificationHaptic } from "@/utils/haptic";

type PhotosStepProps = {
  photos: string[];
  profilePhoto?: string;
  error?: string;
  onPhotosChange: (photos: string[]) => void;
  onProfilePhotoChange: (uri: string) => void;
};

/** Real gallery/camera flow: pick, capture, set as profile photo, remove. */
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

  return (
    <View style={{ gap: spacing.xl }}>
      {/* <LinearGradient
        colors={[colors.primarySoft, colors.card]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          padding: spacing.lg,
          borderRadius: radii.lg,
          borderWidth: 1,
          borderColor: colors.cardBorder,
        }}
      >
        <View
          style={{
            width: ms(46),
            height: ms(46),
            borderRadius: ms(23),
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.primary,
          }}
        >
          <Ionicons name="images-outline" size={ms(22)} color={colors.textInverse} />
        </View>
        <View style={{ flex: 1, gap: spacing.xxs }}>
          <AppText variant="h2">Great choice!</AppText>
          <AppText variant="body" color="textMuted">The more photos you have, the better.</AppText>
        </View>
      </LinearGradient> */}

      <View>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <AppText variant="h3" style={{ fontWeight: "600" }}>
            Gallery
          </AppText>
          <AppText variant="caption" color={error ? "danger" : "textMuted"}>
            {error ?? `${photos.length} of 6 photos`}
          </AppText>
        </View>
        <AppText
          variant="caption"
          color="textMuted"
          style={{ marginTop: spacing.xxs }}
        >
          Tap a photo to set it as your profile picture.
        </AppText>

        {photos.length === 0 ? (
          <View style={{ marginTop: spacing.md, minHeight: ms(168), justifyContent: "center", borderRadius: radii.lg, borderWidth: 1.5, borderStyle: "dashed", borderColor: colors.cardBorder, backgroundColor: colors.card }}>
            <EmptyState compact icon="image-outline" title="No photos added yet" message="Add at least one photo so other members can see you." />
          </View>
        ) : (
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              gap: spacing.sm,
              marginTop: spacing.md,
            }}
          >
            {photos.map((uri, index) => {
              const selected = uri === profilePhoto;
              return (
                <View
                  key={`${uri}-${index}`}
                  style={{
                    width: "31%",
                    aspectRatio: 1,
                    borderRadius: radii.md,
                    borderWidth: selected ? 2.5 : 0,
                    borderColor: colors.primary,
                    padding: selected ? 2 : 0,
                    overflow: "hidden",
                  }}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Set photo ${index + 1} as profile photo`}
                    accessibilityState={{ selected }}
                    onPress={() => {
                      if (selected) return;
                      successNotificationHaptic();
                      onProfilePhotoChange(uri);
                    }}
                    style={{
                      flex: 1,
                      borderRadius: radii.sm,
                      overflow: "hidden",
                    }}
                  >
                    <Image
                      source={{ uri }}
                      contentFit="cover"
                      style={{ flex: 1 }}
                      transition={180}
                    />
                    {selected ? (
                      <View
                        style={{
                          position: "absolute",
                          bottom: spacing.xs,
                          left: spacing.xs,
                          paddingHorizontal: spacing.xs + 2,
                          paddingVertical: 2,
                          borderRadius: radii.pill,
                          backgroundColor: colors.primary,
                        }}
                      >
                        <AppText variant="captionMedium" color="textInverse">
                          Profile
                        </AppText>
                      </View>
                    ) : null}
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove photo ${index + 1}`}
                    onPress={() => removePhoto(uri)}
                    hitSlop={6}
                    style={{
                      position: "absolute",
                      top: spacing.xs,
                      right: spacing.xs,
                      width: ms(24),
                      height: ms(24),
                      borderRadius: ms(12),
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: "rgba(0,0,0,0.55)",
                    }}
                  >
                    <Ionicons name="close" size={ms(14)} color="#fff" />
                  </Pressable>
                </View>
              );
            })}

            {remaining > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Add more photos"
                onPress={() => void pickFromGallery()}
                disabled={busy}
                style={{
                  width: "31%",
                  aspectRatio: 1,
                  borderRadius: radii.md,
                  borderWidth: 1.5,
                  borderStyle: "dashed",
                  borderColor: colors.cardBorder,
                  backgroundColor: colors.card,
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: busy ? 0.5 : 1,
                }}
              >
                <Ionicons
                  name="add-outline"
                  size={ms(24)}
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
      </View>

      <View style={{ gap: spacing.sm }}>
        <Button
          title="Update Profile Photo"
          variant="primary"
          size="md"
          shape="pill"
          loading={busy}
          disabled={busy}
          leftIcon={
            <Ionicons
              name="camera-outline"
              size={ms(16)}
              color={colors.textInverse}
            />
          }
          onPress={() => void pickFromGallery()}
        />
        {Platform.OS !== "web" ? (
          <Button
            title="Take Photo"
            variant="surface"
            size="md"
            shape="pill"
            disabled={busy}
            leftIcon={
              <Ionicons
                name="aperture-outline"
                size={ms(16)}
                color={colors.primary}
              />
            }
            onPress={() => void takePhoto()}
          />
        ) : null}
        <AppText variant="caption" color="textMuted" align="center">
          Photos are saved on this device. {remaining} remaining.
        </AppText>
      </View>
    </View>
  );
}
