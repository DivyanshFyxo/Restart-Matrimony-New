import Ionicons from "@expo/vector-icons/Ionicons";
import { useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Pressable,
  View,
} from "react-native";

import { profileFeatureApi } from "@/api/profile/api/profile.api";
import { AppText } from "@/components/ui/AppText";
import { queryKeys } from "@/hooks/queries/queryKeys";
import { showPhotoError } from "@/store/photoErrorStore";
import { useAppTheme } from "@/theme/useAppTheme";
import { successNotificationHaptic } from "@/utils/haptic";
import { ORIGINAL_IMAGE_OPTIONS, validateImage } from "@/utils/imageValidation";
import { showPhotoUploadError } from "@/utils/photoUploadError";
import { persistPickedPhoto } from "@/utils/profilePhotos";

type AvatarPickerProps = {
  /** Photo stored on the server. */
  uri?: string;
};

/** Profile photo with a change button. A picked photo is uploaded right away. */
export function AvatarPicker({ uri }: AvatarPickerProps) {
  const { colors, spacing, ms } = useAppTheme();
  const queryClient = useQueryClient();
  const [picked, setPicked] = useState<string>();
  const [uploading, setUploading] = useState(false);

  const shown = picked ?? uri;
  const size = ms(84);

  const pick = async () => {
    if (Platform.OS !== "web") {
      const { granted } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!granted) {
        Alert.alert(
          "Photo library access needed",
          "Allow photo library access to change your profile photo.",
          [
            { text: "Not now", style: "cancel" },
            {
              text: "Open Settings",
              onPress: () => void Linking.openSettings(),
            },
          ],
        );
        return;
      }
    }

    const result = await ImagePicker.launchImageLibraryAsync(
      ORIGINAL_IMAGE_OPTIONS,
    );
    const asset = result.canceled ? undefined : result.assets[0];
    if (!asset) return;

    const invalid = validateImage(asset);
    if (invalid) {
      showPhotoError(invalid);
      return;
    }

    const localUri = await persistPickedPhoto(asset.uri);
    if (!localUri) return;

    // Show the new photo straight away; restore the old one if the upload fails.
    setPicked(localUri);
    setUploading(true);
    try {
      const uploaded = await profileFeatureApi.uploadPhoto(localUri);
      await profileFeatureApi.updateMyProfile({
        displayPicture: uploaded.fileId ?? uploaded.url,
      });
      await queryClient.invalidateQueries({ queryKey: queryKeys.profile.me() });
      successNotificationHaptic();
    } catch (error) {
      setPicked(picked);
      showPhotoUploadError("Could not upload photo", error);
    } finally {
      setUploading(false);
    }
  };

  return (
    <Pressable
      onPress={() => void pick()}
      disabled={uploading}
      accessibilityRole="button"
      accessibilityLabel={shown ? "Change profile photo" : "Add profile photo"}
      accessibilityState={{ busy: uploading }}
      style={{ flexDirection: "row", alignItems: "center", gap: spacing.lg }}
    >
      <View style={{ width: size, height: size }}>
        <View
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            overflow: "hidden",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: colors.primarySoft,
          }}
        >
          {shown ? (
            <Image
              source={{ uri: shown }}
              style={{ width: size, height: size }}
              contentFit="cover"
              transition={150}
            />
          ) : (
            <Ionicons name="person" size={ms(38)} color={colors.primary} />
          )}
          {uploading ? (
            <View
              style={{
                position: "absolute",
                top: 0,
                right: 0,
                bottom: 0,
                left: 0,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "rgba(0,0,0,0.38)",
              }}
            >
              <ActivityIndicator color="#fff" />
            </View>
          ) : null}
        </View>
        <View
          style={{
            position: "absolute",
            right: -2,
            bottom: -2,
            width: ms(30),
            height: ms(30),
            borderRadius: ms(15),
            borderWidth: 2,
            borderColor: colors.card,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: colors.primary,
          }}
        >
          <Ionicons name="camera" size={ms(14)} color="#fff" />
        </View>
      </View>
      <View style={{ flex: 1 }}>
        <AppText variant="bodyMedium">
          {uploading
            ? "Uploading…"
            : shown
              ? "Change profile photo"
              : "Add a profile photo"}
        </AppText>
        <AppText variant="caption" color="textMuted">
          A clear photo of your face works best.
        </AppText>
      </View>
    </Pressable>
  );
}
