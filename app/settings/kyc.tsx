import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Image,
  Linking,
  Pressable,
  View,
  ActivityIndicator,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";

import {
  SettingsScreen,
} from "@/components/sidebar/screens";

import { AppText, Input, Button } from "@/components/ui";
import { useAppTheme } from "@/theme/useAppTheme";
import { notify } from "@/utils/notify";
import { uploadUserFiles } from "@/api/uploads";
import { kycApi, type KycStatus } from "@/api/kyc";

// ─── Types ────────────────────────────────────────────────────────────────
type KycStep = "aadhaar" | "pan" | "photo";
type AadhaarSide = "front" | "back";
type StepStatus = "Done" | "Ready" | "Pending";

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
  iconBg: string;
  tag: string;
}[] = [
  {
    key: "aadhaar",
    label: "Aadhaar Card",
    description: "Upload front and back of your Aadhaar card",
    icon: "id-card-outline",
    iconBg: "#F59E0B",
    tag: "Government ID",
  },
  {
    key: "pan",
    label: "PAN Card",
    description: "Verify your PAN card details instantly",
    icon: "card-outline",
    iconBg: "#6366F1",
    tag: "Tax ID",
  },
  {
    key: "photo",
    label: "Photo Verification",
    description: "Upload a clear selfie for identity verification",
    icon: "camera-outline",
    iconBg: "#06B6D4",
    tag: "Selfie",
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
  e instanceof Error ? e.message : fb;

// ─── Screen ───────────────────────────────────────────────────────────────
export default function KycScreen() {
  const { colors, spacing, radii, ms, isDark } = useAppTheme();

  const [kycData, setKycData] = useState<KycData>(INITIAL_DATA);
  const [statuses, setStatuses] = useState<KycStatus[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);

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
  const getStepStatus = useCallback(
    (step: KycStep): StepStatus => {
      const status = statuses.find(
        (item) => item.kycType?.toLowerCase() === step,
      );
      const s = status?.status?.toLowerCase();

      if (s === "verified") return "Done";
      if (s === "pending" || s === "in_progress") return "Pending";

      if (step === "aadhaar") {
        const { frontMediaId, backMediaId, number } = kycData.aadhaar;
        if (frontMediaId && backMediaId && validateAadhaar(number))
          return "Ready";
      }
      if (step === "pan") {
        if (kycData.pan.verified) return "Done";
        if (validatePan(kycData.pan.number)) return "Ready";
      }
      if (step === "photo" && kycData.photo.mediaId) return "Ready";

      return "Pending";
    },
    [statuses, kycData],
  );

  const completedSteps = useMemo(
    () => STEPS.filter((s) => getStepStatus(s.key) === "Done").length,
    [getStepStatus],
  );
  const progress = completedSteps / STEPS.length;
  const progressPct = Math.round(progress * 100);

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
      formData.append("files", {
        uri,
        type: "image/jpeg",
        name: `${step}-${side ?? "selfie"}-${Date.now()}.jpg`,
      } as unknown as Blob);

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
      notify("Upload failed", getErrorMessage(error, "Please try again."));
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
      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ["images"],
        quality: 0.8,
        allowsEditing: true,
        aspect: side ? [3, 2] : [1, 1],
      };
      const result = fromCamera
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
      if (result.canceled || !result.assets?.[0]) return;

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

  // ── Sub-components ──────────────────────────────────────────────────────
  const StatusPill = ({ status }: { status: StepStatus }) => {
    const map = {
      Done: {
        bg: colors.success + "18",
        fg: colors.success,
        label: "Verified",
      },
      Ready: {
        bg: colors.primary + "18",
        fg: colors.primary,
        label: "Ready",
      },
      Pending: {
        bg: colors.surface,
        fg: colors.textMuted,
        label: "Pending",
      },
    }[status];
    return (
      <View
        style={{
          paddingHorizontal: ms(10),
          paddingVertical: ms(4),
          borderRadius: radii.pill,
          backgroundColor: map.bg,
          borderWidth: 1,
          borderColor: map.fg + "30",
        }}
      >
        <AppText style={{ fontSize: ms(11), fontWeight: "600", color: map.fg }}>
          {map.label}
        </AppText>
      </View>
    );
  };

const DocumentUploadCard = ({
  title,
  subtitle,
  uri,
  mediaId,
  uploadKey,
  onPress,
}: {
  title: string;
  subtitle: string;
  uri: string | null;
  mediaId: string | null;
  uploadKey: string;
  onPress: () => void;
}) => {
    const isUploading = uploading === uploadKey;
    const uploaded = !!mediaId;

    return (
      <Pressable
        onPress={onPress}
        style={{
          borderRadius: radii.lg,
          borderWidth: 1.5,
          borderColor: uploaded
            ? colors.success + "60"
            : isUploading
              ? colors.primary + "60"
              : colors.border,
          borderStyle: uploaded || isUploading ? "solid" : "dashed",
          backgroundColor: uploaded
            ? colors.success + "08"
            : isUploading
              ? colors.primary + "06"
              : "transparent",
          overflow: "hidden",
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            padding: spacing.md,
            gap: spacing.md,
          }}
        >
          {/* Thumbnail / icon */}
          <View
            style={{
              width: ms(56),
              height: ms(56),
              borderRadius: radii.md,
              overflow: "hidden",
              backgroundColor: colors.surface,
              alignItems: "center",
              justifyContent: "center",
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            {uri ? (
              <Image
                source={{ uri }}
                style={{ width: "100%", height: "100%" }}
                resizeMode="cover"
              />
            ) : (
              <Ionicons
                name="cloud-upload-outline"
                size={ms(22)}
                color={colors.textMuted}
              />
            )}
            {isUploading && (
              <View
                style={{
                  position: "absolute",
                  inset: 0,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: "rgba(0,0,0,0.45)",
                }}
              >
                <ActivityIndicator size="small" color="#FFF" />
              </View>
            )}
          </View>

          {/* Text */}
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="bodyMedium">{title}</AppText>
            <AppText variant="caption" color="textMuted">
              {isUploading
                ? "Uploading…"
                : uploaded
                  ? "Uploaded successfully"
                  : subtitle}
            </AppText>
          </View>

          {/* Trailing state */}
          {uploaded ? (
            <View
              style={{
                width: ms(24),
                height: ms(24),
                borderRadius: radii.pill,
                backgroundColor: colors.success,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name="checkmark" size={ms(14)} color="#FFF" />
            </View>
          ) : (
            <Ionicons
              name="chevron-forward"
              size={ms(18)}
              color={colors.textMuted}
            />
          )}
        </View>

        {uri && !uploaded && !isUploading && (
          <View
            style={{
              paddingHorizontal: spacing.md,
              paddingBottom: spacing.sm,
            }}
          >
            <AppText variant="caption" color="danger">
              Upload incomplete — tap to retry
            </AppText>
          </View>
        )}
      </Pressable>
    );
  };

  // ── Step renderers ──────────────────────────────────────────────────────
  const renderAadhaarStep = () => {
    const { frontUri, backUri, frontMediaId, backMediaId, number } =
      kycData.aadhaar;
    const ready = !!frontMediaId && !!backMediaId && validateAadhaar(number);

    return (
      <View style={{ gap: spacing.md }}>
        <DocumentUploadCard
          title="Aadhaar — Front"
          subtitle="Upload the front side"
          uri={frontUri}
          mediaId={frontMediaId}
          uploadKey="aadhaar.front"
          onPress={() => showImageOptions("aadhaar", "front")}
        />
        <DocumentUploadCard
          title="Aadhaar — Back"
          subtitle="Upload the back side"
          uri={backUri}
          mediaId={backMediaId}
          uploadKey="aadhaar.back"
          onPress={() => showImageOptions("aadhaar", "back")}
        />

        <Input
          label="Aadhaar Number"
          placeholder="Enter 12-digit Aadhaar number"
          value={number}
          onChangeText={(text) =>
            setKycData((prev) => ({
              ...prev,
              aadhaar: {
                ...prev.aadhaar,
                number: text.replace(/\D/g, "").slice(0, 12),
              },
            }))
          }
          keyboardType="numeric"
          maxLength={12}
        />

        <View
          style={{
            flexDirection: "row",
            gap: spacing.sm,
            padding: spacing.sm,
            borderRadius: radii.md,
            backgroundColor: colors.surface,
          }}
        >
          <Ionicons
            name="information-circle-outline"
            size={ms(16)}
            color={colors.textMuted}
            style={{ marginTop: 1 }}
          />
          <AppText
            variant="caption"
            color="textMuted"
            style={{ flex: 1, lineHeight: ms(16) }}
          >
            Aadhaar details are submitted only through an authorized, secure
            verification flow.
          </AppText>
        </View>

        <Button
          title="Submit Aadhaar for Verification"
          onPress={() => void handleAadhaarSubmit()}
          loading={loading}
          disabled={!ready || !!uploading}
          size="sm"
          fullWidth
        />
      </View>
    );
  };

  const renderPanStep = () => {
    const { number, verified } = kycData.pan;
    const valid = validatePan(number);
    const showFormatError = number.length === 10 && !valid;

    return (
      <View style={{ gap: spacing.md }}>
        <Input
          label="PAN Number"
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
          maxLength={10}
          autoCapitalize="characters"
        />

        {verified ? (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: spacing.sm,
              padding: spacing.md,
              borderRadius: radii.md,
              backgroundColor: colors.success + "12",
              borderWidth: 1,
              borderColor: colors.success + "40",
            }}
          >
            <Ionicons
              name="checkmark-circle"
              size={ms(20)}
              color={colors.success}
            />
            <View style={{ flex: 1 }}>
              <AppText variant="bodyMedium" color="success">
                PAN verified
              </AppText>
              <AppText variant="caption" color="textMuted">
                Your PAN details have been confirmed
              </AppText>
            </View>
          </View>
        ) : (
          <>
            {showFormatError && (
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: spacing.xs,
                }}
              >
                <Ionicons
                  name="alert-circle-outline"
                  size={ms(14)}
                  color={colors.danger}
                />
                <AppText variant="caption" color="danger">
                  Enter a valid PAN format (e.g. ABCDE1234F)
                </AppText>
              </View>
            )}
            <Button
              title="Verify PAN Instantly"
              onPress={() => void handlePanVerify()}
              loading={loading}
              disabled={!valid || !!uploading}
              size="sm"
              fullWidth
            />
          </>
        )}
      </View>
    );
  };

  const renderPhotoStep = () => {
    const { uri, mediaId } = kycData.photo;

    return (
      <View style={{ gap: spacing.md }}>
        <DocumentUploadCard
          title="Selfie"
          subtitle="Upload a clear face photo"
          uri={uri}
          mediaId={mediaId}
          uploadKey="photo"
          onPress={() => showImageOptions("photo")}
        />

        {mediaId && (
          <View
            style={{
              flexDirection: "row",
              gap: spacing.sm,
              padding: spacing.md,
              borderRadius: radii.md,
              backgroundColor: colors.primary + "10",
              borderWidth: 1,
              borderColor: colors.primary + "30",
            }}
          >
            <Ionicons
              name="shield-checkmark-outline"
              size={ms(18)}
              color={colors.primary}
              style={{ marginTop: 1 }}
            />
            <View style={{ flex: 1 }}>
              <AppText variant="bodyMedium" color="primary">
                Selfie uploaded
              </AppText>
              <AppText variant="caption" color="textMuted">
                Final verification will be submitted by your backend.
              </AppText>
            </View>
          </View>
        )}
      </View>
    );
  };

  const getStepContent = (step: KycStep) => {
    switch (step) {
      case "aadhaar":
        return renderAadhaarStep();
      case "pan":
        return renderPanStep();
      case "photo":
        return renderPhotoStep();
    }
  };

  // ── Render ──────────────────────────────────────────────────────────────
  return (
    <SettingsScreen
      title="KYC Verification"
      subtitle="Secure identity verification"
      menuId="kyc"
    >
      {/* Hero / Progress banner */}
      <View
        style={{
          padding: spacing.lg,
          borderRadius: radii.xl,
          backgroundColor: isDark
            ? colors.primary + "14"
            : colors.primary + "0A",
          borderWidth: 1,
          borderColor: colors.primary + "28",
          gap: spacing.lg,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.md,
          }}
        >
          <View
            style={{
              width: ms(52),
              height: ms(52),
              borderRadius: radii.lg,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: colors.primary + "1F",
            }}
          >
            <Ionicons
              name="shield-checkmark"
              size={ms(26)}
              color={colors.primary}
            />
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <AppText variant="bodyMedium" style={{ fontWeight: "700" }}>
              {completedSteps === STEPS.length
                ? "KYC Complete"
                : "Complete your KYC"}
            </AppText>
            <AppText variant="caption" color="textMuted">
              {completedSteps === STEPS.length
                ? "Your identity has been fully verified."
                : `${STEPS.length - completedSteps} step${
                    STEPS.length - completedSteps === 1 ? "" : "s"
                  } remaining to unlock all features.`}
            </AppText>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <AppText
              variant="bodyMedium"
              color="primary"
              style={{ fontWeight: "700", fontSize: ms(18) }}
            >
              {progressPct}%
            </AppText>
            <AppText variant="caption" color="textMuted">
              {completedSteps}/{STEPS.length}
            </AppText>
          </View>
        </View>

        {/* Progress bar */}
        <View style={{ gap: spacing.xs }}>
          <View
            style={{
              height: ms(8),
              backgroundColor: colors.border,
              borderRadius: radii.pill,
              overflow: "hidden",
            }}
          >
            <View
              style={{
                width: `${progressPct}%`,
                height: "100%",
                backgroundColor: colors.primary,
                borderRadius: radii.pill,
              }}
            />
          </View>
          <View
            style={{ flexDirection: "row", justifyContent: "space-between" }}
          >
            <AppText variant="caption" color="textMuted">
              Verification progress
            </AppText>
            <AppText
              variant="caption"
              color="primary"
              style={{ fontWeight: "600" }}
            >
              {completedSteps} verified
            </AppText>
          </View>
        </View>
      </View>

      {/* Journey overview */}
      <View
        style={{
          gap: spacing.md,
          marginTop: spacing.md,
          padding: spacing.lg,
          borderRadius: radii.xl,
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor: colors.cardBorder,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <AppText variant="bodyMedium" style={{ fontWeight: "700" }}>
            Verification Journey
          </AppText>
          <AppText variant="caption" color="textMuted">
            {completedSteps} of {STEPS.length} done
          </AppText>
        </View>

        {STEPS.map((step, index) => {
          const status = getStepStatus(step.key);
          const done = status === "Done";
          const ready = status === "Ready";
          const isLast = index === STEPS.length - 1;

          return (
            <View
              key={step.key}
              style={{ flexDirection: "row", gap: spacing.md }}
            >
              {/* Timeline rail */}
              <View style={{ alignItems: "center", width: ms(34) }}>
                <View
                  style={{
                    width: ms(34),
                    height: ms(34),
                    borderRadius: radii.pill,
                    justifyContent: "center",
                    alignItems: "center",
                    backgroundColor: done
                      ? colors.success
                      : ready
                        ? colors.primary + "15"
                        : colors.surface,
                    borderWidth: 1.5,
                    borderColor: done
                      ? colors.success
                      : ready
                        ? colors.primary
                        : colors.border,
                  }}
                >
                  {done ? (
                    <Ionicons name="checkmark" size={ms(16)} color="#FFF" />
                  ) : (
                    <AppText
                      style={{
                        fontSize: ms(12),
                        fontWeight: "700",
                        color: ready ? colors.primary : colors.textMuted,
                      }}
                    >
                      {index + 1}
                    </AppText>
                  )}
                </View>
                {!isLast && (
                  <View
                    style={{
                      flex: 1,
                      width: 2,
                      minHeight: ms(20),
                      backgroundColor: done
                        ? colors.success + "60"
                        : colors.border,
                      marginVertical: 4,
                    }}
                  />
                )}
              </View>

              {/* Content */}
              <View
                style={{
                  flex: 1,
                  gap: 4,
                  paddingBottom: isLast ? 0 : spacing.sm,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: spacing.sm,
                  }}
                >
                  <AppText variant="bodyMedium" style={{ fontWeight: "600" }}>
                    {step.label}
                  </AppText>
                  <StatusPill status={status} />
                </View>
                <AppText variant="caption" color="textMuted">
                  {done
                    ? "Verified successfully"
                    : ready
                      ? "Ready for verification"
                      : step.description}
                </AppText>
              </View>
            </View>
          );
        })}
      </View>

      {/* Step forms */}
      {STEPS.map((step) => {
        const status = getStepStatus(step.key);
        const done = status === "Done";

        return (
          <View key={step.key} style={{ marginTop: spacing.md }}>
            <View
              style={{
                borderRadius: radii.xl,
                backgroundColor: colors.card,
                borderWidth: 1,
                borderColor: colors.cardBorder,
                overflow: "hidden",
              }}
            >
              {/* Section header */}
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: spacing.md,
                  padding: spacing.md,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.border,
                  backgroundColor: isDark
                    ? (done ? colors.success : step.iconBg) + "10"
                    : (done ? colors.success : step.iconBg) + "08",
                }}
              >
                <View
                  style={{
                    width: ms(40),
                    height: ms(40),
                    borderRadius: radii.md,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor:
                      (done ? colors.success : step.iconBg) + "22",
                  }}
                >
                  <Ionicons
                    name={done ? "checkmark-circle" : step.icon}
                    size={ms(20)}
                    color={done ? colors.success : step.iconBg}
                  />
                </View>

                <View style={{ flex: 1, gap: 1 }}>
                  <AppText variant="bodyMedium" style={{ fontWeight: "700" }}>
                    {step.label}
                  </AppText>
                  <AppText variant="caption" color="textMuted">
                    {step.tag}
                  </AppText>
                </View>

                <StatusPill status={status} />
              </View>

              {/* Section body */}
              <View style={{ padding: spacing.md }}>
                {getStepContent(step.key)}
              </View>
            </View>
          </View>
        );
      })}

      {/* Security footer */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-start",
          gap: spacing.sm,
          padding: spacing.md,
          marginTop: spacing.md,
          marginBottom: spacing.xl,
          borderRadius: radii.lg,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
        }}
      >
        <Ionicons
          name="lock-closed-outline"
          size={ms(18)}
          color={colors.textMuted}
          style={{ marginTop: 1 }}
        />
        <View style={{ flex: 1, gap: 3 }}>
          <AppText variant="bodyMedium" style={{ fontWeight: "600" }}>
            Your information is secure
          </AppText>
          <AppText
            variant="caption"
            color="textMuted"
            style={{ lineHeight: ms(16) }}
          >
            Upload identity documents only through authorized verification.
            Never share document numbers or images with anyone.
          </AppText>
        </View>
      </View>
    </SettingsScreen>
  );
}
