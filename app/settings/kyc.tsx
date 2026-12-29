import { useCallback, useEffect, useState } from "react";
import { Alert, Linking, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";

import {
  KycNotice,
  KycStepCard,
  KycSummary,
  KycUpload,
  type KycStage,
} from "@/components/kyc/KycParts";
import { SettingsScreen } from "@/components/sidebar/screens";

import { AppText, Input, Button } from "@/components/ui";
import { showPhotoError } from "@/store/photoErrorStore";
import { useAppTheme } from "@/theme/useAppTheme";
import {
  createImageUploadPart,
  ORIGINAL_IMAGE_OPTIONS,
  validateImage,
} from "@/utils/imageValidation";
import { notify } from "@/utils/notify";
import { showPhotoUploadError } from "@/utils/photoUploadError";
import { getErrorMessage as getApiErrorMessage } from "@/api/errors";
import { uploadUserFiles } from "@/api/uploads";
import { kycApi, type KycStatus } from "@/api/kyc";

// ─── Types ────────────────────────────────────────────────────────────────
type KycStep = "aadhaar" | "pan" | "photo";
type AadhaarSide = "front" | "back";

type KycData = {
  aadhaar: {
    frontUri: string | null;
    backUri: string | null;
    frontMediaId: string | null;
    backMediaId: string | null;
    number: string;
  };
  pan: { number: string; verified: boolean };
  photo: { uri: string | null; mediaId: string | null };
};

// ─── Constants ────────────────────────────────────────────────────────────
const STEPS: {
  key: KycStep;
  label: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  {
    key: "aadhaar",
    label: "Aadhaar card",
    description: "Photos of both sides and the number",
    icon: "id-card-outline",
  },
  {
    key: "pan",
    label: "PAN card",
    description: "Just the number, checked instantly",
    icon: "card-outline",
  },
  {
    key: "photo",
    label: "Selfie",
    description: "One clear photo of your face",
    icon: "camera-outline",
  },
];

const INITIAL_DATA: KycData = {
  aadhaar: {
    frontUri: null,
    backUri: null,
    frontMediaId: null,
    backMediaId: null,
    number: "",
  },
  pan: { number: "", verified: false },
  photo: { uri: null, mediaId: null },
};

// ─── Helpers ──────────────────────────────────────────────────────────────
function extractMediaId(response: unknown): string | null {
  if (!response || typeof response !== "object") return null;
  const record = response as Record<string, unknown>;
  const data =
    record.data && typeof record.data === "object"
      ? (record.data as Record<string, unknown>)
      : record;
  const id = data.mediaId ?? data.media_id ?? data.id;
  return typeof id === "string" && id.length > 0 ? id : null;
}
const validatePan = (v: string) => /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(v);
const validateAadhaar = (v: string) => /^\d{12}$/.test(v.replace(/\D/g, ""));
const getErrorMessage = (e: unknown, fb: string) =>
  e instanceof Error ? getApiErrorMessage(e) : fb;

// ─── Screen ───────────────────────────────────────────────────────────────
export default function KycScreen() {
  const { colors, spacing, ms } = useAppTheme();

  const [kycData, setKycData] = useState<KycData>(INITIAL_DATA);
  const [statuses, setStatuses] = useState<KycStatus[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  // undefined: open the first unfinished step. null: the user closed them all.
  const [openStep, setOpenStep] = useState<KycStep | null | undefined>();
  /** Steps in review whose form the user opened again. */
  const [resubmitting, setResubmitting] = useState<KycStep[]>([]);

  // ── Data ────────────────────────────────────────────────────────────────
  const fetchStatuses = useCallback(async () => {
    try {
      const response = await kycApi.getStatus();
      setStatuses(response ?? []);
    } catch {
      notify("Unable to load KYC", "Please try again later.");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchStatuses();
  }, [fetchStatuses]);

  // ── Derived state ───────────────────────────────────────────────────────
  const serverStatus = (step: KycStep) =>
    statuses.find((item) => item.kycType?.toLowerCase() === step);

  const getStage = (step: KycStep): KycStage => {
    const status = serverStatus(step)?.status?.toLowerCase();
    if (status === "verified") return "verified";
    if (step === "pan" && kycData.pan.verified) return "verified";

    const { frontMediaId, backMediaId, number } = kycData.aadhaar;
    const ready =
      step === "aadhaar"
        ? Boolean(frontMediaId && backMediaId) && validateAadhaar(number)
        : step === "pan"
          ? validatePan(kycData.pan.number)
          : Boolean(kycData.photo.mediaId);

    const editing = resubmitting.includes(step);
    if (!editing && (status === "pending" || status === "in_progress"))
      return "review";
    if (ready) return "ready";
    return status === "rejected" ? "rejected" : "todo";
  };

  const stages = STEPS.map((step) => getStage(step.key));
  const firstUnfinished = STEPS.find(
    (_, index) => stages[index] !== "verified" && stages[index] !== "review",
  )?.key;
  const visibleStep = openStep === undefined ? firstUnfinished : openStep;

  // ── Permissions ─────────────────────────────────────────────────────────
  const requestPermission = async (
    kind: "camera" | "library",
  ): Promise<boolean> => {
    try {
      const result =
        kind === "camera"
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (result.granted) return true;

      Alert.alert(
        kind === "camera" ? "Camera permission" : "Gallery permission",
        kind === "camera"
          ? "Allow camera access to take a document photo."
          : "Allow photo library access to select a document.",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Open Settings", onPress: () => Linking.openSettings() },
        ],
      );
      return false;
    } catch {
      notify("Permission error", "Could not request permission.");
      return false;
    }
  };

  // ── Upload ──────────────────────────────────────────────────────────────
  const uploadAndSetMediaId = async (
    step: KycStep,
    side: AadhaarSide | undefined,
    uri: string,
  ): Promise<boolean> => {
    const key = side ? `${step}.${side}` : step;
    if (uploading) return false;
    setUploading(key);

    try {
      const formData = new FormData();
      // Throws before the request when the file is not an allowed image.
      formData.append(
        "files",
        createImageUploadPart(uri, `${step}-${side ?? "selfie"}-${Date.now()}`),
      );

      const response = await uploadUserFiles(formData);
      const mediaId = extractMediaId(response);
      if (!mediaId) throw new Error("Upload succeeded but media ID missing.");

      if (step === "aadhaar" && side) {
        setKycData((prev) => ({
          ...prev,
          aadhaar: { ...prev.aadhaar, [`${side}MediaId`]: mediaId },
        }));
      }
      if (step === "photo") {
        setKycData((prev) => ({
          ...prev,
          photo: { ...prev.photo, mediaId },
        }));
      }
      notify("Upload successful", "Your image has been uploaded.");
      return true;
    } catch (error) {
      showPhotoUploadError("Upload failed", error);
      return false;
    } finally {
      setUploading(null);
    }
  };

  // ── Image picker ────────────────────────────────────────────────────────
  const pickImage = async (
    step: KycStep,
    side?: AadhaarSide,
    fromCamera = false,
  ) => {
    if (uploading || loading) return;
    const permission = await requestPermission(
      fromCamera ? "camera" : "library",
    );
    if (!permission) return;

    try {
      const result = fromCamera
        ? await ImagePicker.launchCameraAsync({
            mediaTypes: ["images"],
            quality: 0.8,
            allowsEditing: true,
            aspect: side ? [3, 2] : [1, 1],
          })
        : await ImagePicker.launchImageLibraryAsync(ORIGINAL_IMAGE_OPTIONS);
      if (result.canceled || !result.assets?.[0]) return;

      const invalid = validateImage(result.assets[0]);
      if (invalid) {
        showPhotoError(invalid);
        return;
      }

      const uri = result.assets[0].uri;

      if (step === "aadhaar" && side) {
        setKycData((prev) => ({
          ...prev,
          aadhaar: {
            ...prev.aadhaar,
            [`${side}Uri`]: uri,
            [`${side}MediaId`]: null,
          },
        }));
      }
      if (step === "photo") {
        setKycData((prev) => ({
          ...prev,
          photo: { uri, mediaId: null },
        }));
      }
      await uploadAndSetMediaId(step, side, uri);
    } catch {
      notify("Image error", "Could not select the image.");
    }
  };

  const showImageOptions = (step: KycStep, side?: AadhaarSide) => {
    Alert.alert(
      side
        ? `Aadhaar ${side}`
        : step === "photo"
          ? "Profile selfie"
          : "Upload document",
      "Choose how you want to upload your image.",
      [
        { text: "Take Photo", onPress: () => void pickImage(step, side, true) },
        {
          text: "Choose from Gallery",
          onPress: () => void pickImage(step, side, false),
        },
        { text: "Cancel", style: "cancel" },
      ],
    );
  };

  // ── Submissions ─────────────────────────────────────────────────────────
  const handleAadhaarSubmit = async () => {
    const { frontMediaId, backMediaId, number } = kycData.aadhaar;
    if (!frontMediaId || !backMediaId) {
      notify("Documents missing", "Upload both sides of your Aadhaar.");
      return;
    }
    if (!validateAadhaar(number)) {
      notify("Invalid Aadhaar", "Enter a valid 12-digit Aadhaar number.");
      return;
    }
    setLoading(true);
    try {
      await kycApi.submitAadhaar({
        frontMediaId,
        backMediaId,
        number: number.replace(/\D/g, ""),
      });
      notify("Submitted", "Aadhaar sent for verification.");
      setResubmitting((prev) => prev.filter((step) => step !== "aadhaar"));
      await fetchStatuses();
    } catch (error) {
      notify(
        "Submission failed",
        getErrorMessage(error, "Could not submit Aadhaar."),
      );
    } finally {
      setLoading(false);
    }
  };

  const handlePanVerify = async () => {
    const number = kycData.pan.number.trim().toUpperCase();
    if (!validatePan(number)) {
      notify("Invalid PAN", "Enter a valid PAN, e.g. ABCDE1234F.");
      return;
    }
    setLoading(true);
    try {
      await kycApi.verifyPan(number);
      setKycData((prev) => ({
        ...prev,
        pan: { ...prev.pan, verified: true },
      }));
      notify("Verified", "Your PAN has been verified successfully.");
      await fetchStatuses();
    } catch (error) {
      notify(
        "Verification failed",
        getErrorMessage(error, "Could not verify PAN."),
      );
    } finally {
      setLoading(false);
    }
  };

  // ── Step forms ──────────────────────────────────────────────────────────
  const renderAadhaarForm = (stage: KycStage) => {
    const { frontUri, backUri, frontMediaId, backMediaId, number } =
      kycData.aadhaar;

    return (
      <>
        <View style={{ flexDirection: "row", gap: spacing.md }}>
          <KycUpload
            label="Front"
            uri={frontUri}
            uploaded={Boolean(frontMediaId)}
            uploading={uploading === "aadhaar.front"}
            disabled={Boolean(uploading) || loading}
            onPress={() => showImageOptions("aadhaar", "front")}
          />
          <KycUpload
            label="Back"
            uri={backUri}
            uploaded={Boolean(backMediaId)}
            uploading={uploading === "aadhaar.back"}
            disabled={Boolean(uploading) || loading}
            onPress={() => showImageOptions("aadhaar", "back")}
          />
        </View>
        <Input
          label="Aadhaar number"
          placeholder="1234 5678 9012"
          value={number.replace(/(\d{4})(?=\d)/g, "$1 ")}
          onChangeText={(text) =>
            setKycData((prev) => ({
              ...prev,
              aadhaar: {
                ...prev.aadhaar,
                number: text.replace(/\D/g, "").slice(0, 12),
              },
            }))
          }
          keyboardType="number-pad"
          maxLength={14}
        />
        <Button
          title="Submit Aadhaar"
          size="md"
          shape="pill"
          onPress={() => void handleAadhaarSubmit()}
          loading={loading}
          disabled={stage !== "ready" || Boolean(uploading)}
        />
      </>
    );
  };

  const renderPanForm = (stage: KycStage) => {
    const { number } = kycData.pan;
    return (
      <>
        <Input
          label="PAN number"
          placeholder="ABCDE1234F"
          value={number}
          onChangeText={(text) =>
            setKycData((prev) => ({
              ...prev,
              pan: {
                number: text
                  .toUpperCase()
                  .replace(/[^A-Z0-9]/g, "")
                  .slice(0, 10),
                verified: false,
              },
            }))
          }
          error={
            number.length === 10 && !validatePan(number)
              ? "Use the format ABCDE1234F."
              : undefined
          }
          maxLength={10}
          autoCapitalize="characters"
          autoCorrect={false}
        />
        <Button
          title="Verify PAN"
          size="md"
          shape="pill"
          onPress={() => void handlePanVerify()}
          loading={loading}
          disabled={stage !== "ready" || Boolean(uploading)}
        />
      </>
    );
  };

  const renderSelfieForm = () => {
    const { uri, mediaId } = kycData.photo;
    return (
      <>
        <KycUpload
          shape="selfie"
          label="Your selfie"
          uri={uri}
          uploaded={Boolean(mediaId)}
          uploading={uploading === "photo"}
          disabled={Boolean(uploading) || loading}
          onPress={() => showImageOptions("photo")}
        />
        <AppText variant="caption" color="textMuted" align="center">
          Face the light, look at the camera, and take off sunglasses or a mask.
        </AppText>
      </>
    );
  };

  const renderStep = (step: KycStep, stage: KycStage) => {
    if (stage === "verified") {
      return <KycNotice stage="verified" message="This check is complete." />;
    }
    if (stage === "review") {
      return (
        <KycNotice
          stage="review"
          message="We have received this and it is being checked."
          actionLabel="Send it again"
          onAction={() => setResubmitting((prev) => [...prev, step])}
        />
      );
    }
    const status = serverStatus(step);
    return (
      <>
        {status?.status?.toLowerCase() === "rejected" ? (
          <KycNotice
            stage="rejected"
            message={
              status.rejectionReason ||
              "This could not be verified. Check the details and send it again."
            }
          />
        ) : null}
        {step === "aadhaar"
          ? renderAadhaarForm(stage)
          : step === "pan"
            ? renderPanForm(stage)
            : renderSelfieForm()}
      </>
    );
  };

  // ── Render ──────────────────────────────────────────────────────────────
  return (
    <SettingsScreen title="KYC Verification" menuId="kyc">
      <KycSummary stages={stages} />

      {STEPS.map((step, index) => {
        const stage = stages[index] ?? "todo";
        const open = visibleStep === step.key;
        return (
          <KycStepCard
            key={step.key}
            icon={step.icon}
            title={step.label}
            description={step.description}
            stage={stage}
            open={open}
            onToggle={() => setOpenStep(open ? null : step.key)}
          >
            {renderStep(step.key, stage)}
          </KycStepCard>
        );
      })}

      <View
        style={{
          flexDirection: "row",
          gap: spacing.sm,
          paddingHorizontal: spacing.sm,
          paddingTop: spacing.sm,
        }}
      >
        <Ionicons
          name="lock-closed-outline"
          size={ms(16)}
          color={colors.textMuted}
        />
        <AppText variant="caption" color="textMuted" style={{ flex: 1 }}>
          Only upload your documents here. Never share them, or their numbers,
          with other members in chat.
        </AppText>
      </View>
    </SettingsScreen>
  );
}
