import Ionicons from "@expo/vector-icons/Ionicons";
import { useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Pressable,
  View,
} from "react-native";

import { useDropdownOptions } from "@/api/dropdown/useDropdown";
import { profileFeatureApi } from "@/api/profile/api/profile.api";
import { useMyProfile, useUpdateProfile } from "@/api/profile/hooks/useProfile";
import { DateField } from "@/components/auth/DateField";
import { AppText } from "@/components/ui/AppText";
import { CustomInput } from "@/components/ui/CustomInput";
import { SelectField } from "@/components/ui/SelectField";
import { queryKeys } from "@/hooks/queries/queryKeys";
import { useAppTheme, useThemedStyles } from "@/theme/useAppTheme";
import { successNotificationHaptic } from "@/utils/haptic";
import { notify } from "@/utils/notify";
import { persistPickedPhoto } from "@/utils/profilePhotos";
import { UpdateProfileShell } from "./updateProfileShell";

const MIN_AGE = 18;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type FormValues = {
  fullName: string;
  dateOfBirth: string;
  gender: string;
  profileCreatedBy: string;
  email: string;
  privacy: string;
};

const EMPTY_VALUES: FormValues = {
  fullName: "",
  dateOfBirth: "",
  gender: "",
  profileCreatedBy: "",
  email: "",
  privacy: "",
};

/** ISO/API date -> DD/MM/YYYY for DateField. */
function toDisplayDob(value?: string): string {
  if (!value) return "";
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) return value;
  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return iso ? `${iso[3]}/${iso[2]}/${iso[1]}` : value;
}

/** Age in full years from a DD/MM/YYYY string, or null if it is not a real date. */
function ageFromDisplayDob(value: string): number | null {
  const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const birth = new Date(year, month - 1, day);

  const isRealDate =
    birth.getFullYear() === year &&
    birth.getMonth() === month - 1 &&
    birth.getDate() === day;
  if (!isRealDate) return null;

  const today = new Date();
  let age = today.getFullYear() - year;
  const birthdayPassed =
    today.getMonth() > month - 1 ||
    (today.getMonth() === month - 1 && today.getDate() >= day);
  if (!birthdayPassed) age -= 1;
  return age;
}

function validate(values: FormValues): Record<string, string> {
  const errors: Record<string, string> = {};

  const name = values.fullName.trim();
  if (!name) errors.fullName = "Full name is required";
  else if (name.length < 2) errors.fullName = "Enter your full name";

  if (!values.dateOfBirth.trim()) {
    errors.dateOfBirth = "Date of birth is required";
  } else {
    const age = ageFromDisplayDob(values.dateOfBirth);
    if (age === null) errors.dateOfBirth = "Enter a valid date of birth";
    else if (age < MIN_AGE)
      errors.dateOfBirth = `You must be at least ${MIN_AGE} years old`;
  }

  if (!values.gender) errors.gender = "Gender is required";

  const email = values.email.trim();
  if (email && !EMAIL_PATTERN.test(email)) {
    errors.email = "Enter a valid email address";
  }

  return errors;
}

export default function BasicDetailsStep() {
  const t = useAppTheme();
  const { spacing } = t;
  const queryClient = useQueryClient();
  const { data: profile } = useMyProfile();
  const updateProfile = useUpdateProfile();

  const [avatarUri, setAvatarUri] = useState<string | undefined>(undefined);
  const [avatarUploading, setAvatarUploading] = useState(false);

  const dropdowns = useDropdownOptions([
    "gender",
    "profile_created_by",
    "privacy",
  ]);

  const [values, setValues] = useState<FormValues>(EMPTY_VALUES);
  const [initialValues, setInitialValues] = useState<FormValues | null>(null);
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const hydrated = initialValues !== null;
  const isDirty =
    hydrated &&
    (Object.keys(values) as (keyof FormValues)[]).some(
      (key) => values[key] !== initialValues[key],
    );

  const setField = <K extends keyof FormValues>(
    key: K,
    value: FormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    // Clear the error of a field as soon as the user edits it.
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  // Prefill every field from the profile API once, as soon as it loads.
  const hydratedRef = useRef(false);
  useEffect(() => {
    if (!profile || hydratedRef.current) return;
    hydratedRef.current = true;

    const loaded: FormValues = {
      fullName:
        profile.fullName ??
        profile.name ??
        [profile.firstName, profile.lastName].filter(Boolean).join(" "),
      dateOfBirth: toDisplayDob(profile.dateOfBirth),
      gender: profile.gender ?? "",
      profileCreatedBy: profile.profileCreatedBy ?? "",
      email: profile.email ?? "",
      privacy: profile.privacy ?? "",
    };

    /* eslint-disable react-hooks/set-state-in-effect */
    if (profile.profilePhoto) setAvatarUri(profile.profilePhoto);
    setPhone(profile.phoneNumber ?? "");
    setValues(loaded);
    setInitialValues(loaded);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [profile]);

  const photoStyles = useThemedStyles((th) => ({
    avatarWrapper: {
      alignSelf: "center" as const,
      marginBottom: th.spacing.sm,
    },
    avatarOuter: {
      width: th.ms(100),
      height: th.ms(100),
      borderRadius: th.ms(50),
      backgroundColor: th.colors.cardBorder,
      alignItems: "center" as const,
      justifyContent: "center" as const,
      overflow: "hidden" as const,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.14,
      shadowRadius: 10,
      elevation: 6,
    },
    avatar: {
      width: th.ms(100),
      height: th.ms(100),
    },
    uploadOverlay: {
      position: "absolute" as const,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      alignItems: "center" as const,
      justifyContent: "center" as const,
      backgroundColor: "rgba(0,0,0,0.38)",
    },
    cameraBtn: {
      position: "absolute" as const,
      bottom: 0,
      right: 0,
      width: th.ms(32),
      height: th.ms(32),
      borderRadius: th.ms(16),
      backgroundColor: th.colors.primary,
      alignItems: "center" as const,
      justifyContent: "center" as const,
      borderWidth: 2,
      borderColor: th.colors.background,
    },
  }));

  const pickAvatar = async () => {
    if (avatarUploading) return;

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

    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: "images",
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });
    if (picked.canceled || !picked.assets[0]) return;

    const localUri = await persistPickedPhoto(picked.assets[0].uri);
    if (!localUri) return;

    // Show the new photo straight away; restore the old one if the upload fails.
    const previousUri = avatarUri;
    setAvatarUri(localUri);
    setAvatarUploading(true);

    try {
      const uploaded = await profileFeatureApi.uploadPhoto(localUri);
      if (uploaded.url) setAvatarUri(uploaded.url);
      await profileFeatureApi.updateMyProfile({
        displayPicture: uploaded.fileId ?? uploaded.url,
      });
      await queryClient.invalidateQueries({ queryKey: queryKeys.profile.me() });
      successNotificationHaptic();
    } catch {
      notify("Could not upload photo", "Please try again.");
      setAvatarUri(previousUri);
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleSave = async () => {
    // Nothing edited: just leave instead of calling the API.
    if (!isDirty) {
      if (router.canGoBack()) router.back();
      else router.replace("/(tabs)/profile");
      return;
    }

    const nextErrors = validate(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      notify("Almost there", "Please complete the highlighted fields.");
      return;
    }

    const name = values.fullName.trim();
    const spaceIdx = name.indexOf(" ");
    const optional = (value: string) =>
      value.trim() ? value.trim() : undefined;

    try {
      await updateProfile.mutateAsync({
        fullName: name,
        firstName: spaceIdx > 0 ? name.slice(0, spaceIdx) : name,
        ...(spaceIdx > 0 ? { lastName: name.slice(spaceIdx + 1) } : {}),
        dateOfBirth: values.dateOfBirth,
        gender: values.gender,
        profileCreatedBy: optional(values.profileCreatedBy),
        email: optional(values.email),
        privacy: optional(values.privacy),
      });
      successNotificationHaptic();
    } catch (error) {
      notify(
        "Could not save profile",
        error instanceof Error ? error.message : "Please try again.",
      );
      return;
    }

    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/profile");
  };

  return (
    <UpdateProfileShell
      title="Basic Information"
      nextLoading={updateProfile.isPending || avatarUploading}
      submitDisabled={!hydrated}
      hasChanges={isDirty}
      onSubmit={() => void handleSave()}
    >
      <View style={{ gap: spacing.lg }}>
        {/* Profile photo: circular and centred */}
        <Pressable
          style={photoStyles.avatarWrapper}
          onPress={() => void pickAvatar()}
          disabled={avatarUploading}
          accessibilityRole="button"
          accessibilityLabel="Change profile photo"
          accessibilityState={{ busy: avatarUploading }}
        >
          <View style={photoStyles.avatarOuter}>
            {avatarUri ? (
              <Image
                source={{ uri: avatarUri }}
                style={photoStyles.avatar}
                contentFit="cover"
                transition={150}
              />
            ) : (
              <Ionicons
                name="person"
                size={t.ms(48)}
                color={t.colors.textMuted}
              />
            )}
            {avatarUploading ? (
              <View style={photoStyles.uploadOverlay}>
                <ActivityIndicator color="#fff" />
              </View>
            ) : null}
          </View>
          <View style={photoStyles.cameraBtn}>
            <Ionicons name="camera" size={t.ms(16)} color="#fff" />
          </View>
        </Pressable>

        <CustomInput
          label="Full name"
          required
          value={values.fullName}
          onChangeText={(text) => setField("fullName", text)}
          error={errors.fullName}
          placeholder="Your full name"
          icon="person-outline"
          autoCapitalize="words"
        />

        <View>
          <View style={{ flexDirection: "row", marginBottom: spacing.sm }}>
            <AppText variant="bodyMedium">Date of birth</AppText>
            <AppText variant="bodyMedium" color="primary">
              {" "}
              *
            </AppText>
          </View>
          <DateField
            value={values.dateOfBirth}
            onChange={(date) => setField("dateOfBirth", date)}
            error={errors.dateOfBirth}
          />
        </View>

        <SelectField
          label="Gender"
          required
          value={values.gender}
          options={dropdowns.gender ?? []}
          onChange={(value) => setField("gender", value as string)}
          error={errors.gender}
          placeholder="Select gender"
          icon="person-outline"
        />

        <CustomInput
          label="Phone number"
          value={phone}
          onChangeText={setPhone}
          placeholder="Your phone number"
          icon="call-outline"
          keyboardType="phone-pad"
          disabled
          helperText="Your verified phone number cannot be changed here."
        />

        <CustomInput
          label="Email"
          value={values.email}
          onChangeText={(text) => setField("email", text)}
          error={errors.email}
          placeholder="Your email address"
          icon="mail-outline"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />

        <SelectField
          label="Profile created by"
          value={values.profileCreatedBy}
          options={dropdowns.profile_created_by ?? []}
          onChange={(value) => setField("profileCreatedBy", value as string)}
          placeholder="Who created this profile?"
          icon="person-add-outline"
        />

        <SelectField
          label="Profile privacy"
          value={values.privacy}
          options={dropdowns.privacy ?? []}
          onChange={(value) => setField("privacy", value as string)}
          placeholder="Select privacy"
          icon="lock-closed-outline"
        />
      </View>
    </UpdateProfileShell>
  );
}
