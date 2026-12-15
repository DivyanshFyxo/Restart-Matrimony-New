import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { interactionsApi } from "@/api/interactions";
import {
  useProfileById,
  useReceivedInterests,
  useRespondToInterest,
  useSaveProfile,
  useSendInterest,
  useUnsaveProfile,
  useInterestStatus,
} from "@/api/profile/hooks/useProfile";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { IconButton, type IconName } from "@/components/ui/IconButton";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAppTheme } from "@/theme/useAppTheme";
import { getDisplayName, formatValue } from "@/utils/format";
import { navigateBack } from "@/utils/navigation";
import {
  selectionHaptic,
  successNotificationHaptic,
  errorNotificationHaptic,
} from "@/utils/haptic";
import { notify } from "@/utils/notify";
import { getProfilePhotos } from "@/utils/profile";
import { profileImageSource } from "@/utils/image";

type DetailRow = [string, string];

function DetailCard({
  title,
  icon,
  rows,
}: {
  title: string;
  icon: IconName;
  rows: DetailRow[];
}) {
  const { colors, spacing, radii, ms, isDark } = useAppTheme();
  if (rows.length === 0) return null;

  return (
    <View style={{ gap: spacing.sm }}>
      <View
        style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs }}
      >
        <View
          style={{
            width: ms(28),
            height: ms(28),
            borderRadius: ms(8),
            backgroundColor: colors.primarySoft,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons name={icon} size={ms(16)} color={colors.primary} />
        </View>
        <AppText
          style={{
            fontFamily: "Poppins_600SemiBold",
            fontSize: ms(15),
            lineHeight: ms(22),
            color: colors.text,
          }}
        >
          {title}
        </AppText>
      </View>

      <View
        style={{
          borderRadius: radii.xl,
          borderWidth: 1,
          borderColor: colors.cardBorder,
          backgroundColor: colors.card,
          padding: spacing.md,
          gap: spacing.sm,
        }}
      >
        {rows.map(([label, value], index) => (
          <View key={label}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                gap: spacing.md,
                paddingVertical: spacing.xs,
              }}
            >
              <AppText
                style={{
                  fontFamily: "Poppins_400Regular",
                  fontSize: ms(12),
                  lineHeight: ms(18),
                  color: colors.textMuted,
                }}
              >
                {label}
              </AppText>

              <View
                style={{
                  backgroundColor: isDark ? colors.surface : "#F3F4F6",
                  paddingHorizontal: ms(10),
                  paddingVertical: ms(4),
                  borderRadius: radii.md,
                  maxWidth: "60%",
                }}
              >
                <AppText
                  style={{
                    fontFamily: "Poppins_500Medium",
                    fontSize: ms(12),
                    lineHeight: ms(18),
                    color: colors.text,
                  }}
                  numberOfLines={2}
                >
                  {value}
                </AppText>
              </View>
            </View>
            {index < rows.length - 1 ? (
              <View
                style={{
                  height: 1,
                  backgroundColor: colors.border,
                  opacity: 0.5,
                  marginTop: spacing.xs,
                }}
              />
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}

// Apply formatValue to all entries before filtering
function toDetailRows(
  entries: [string, string | number | undefined][],
): DetailRow[] {
  return entries
    .map(([label, val]) => [label, formatValue(val)] as DetailRow)
    .filter(([_, val]) => val.length > 0);
}

export default function MemberProfileScreen() {
  const params = useLocalSearchParams<{
    id?: string | string[];
    interestId?: string | string[];
  }>();
  const profileId = Array.isArray(params.id)
    ? (params.id[0] ?? "")
    : (params.id ?? "");

  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, spacing, radii, ms, width, isDark } = useAppTheme();

  const profileQuery = useProfileById(profileId);
  const interestStatusQuery = useInterestStatus(profileId);
  const receivedInterestsQuery = useReceivedInterests(
    1,
    Boolean(profileId),
    true, // always refresh on mount so received interests are fresh
  );
  const sendInterest = useSendInterest();
  const saveProfile = useSaveProfile();
  const unsaveProfile = useUnsaveProfile();
  const respondInterest = useRespondToInterest();

  const profile = profileQuery.data;
  const interestStatus = interestStatusQuery.data;

  // Derived state from the interest status API
  const receivedInterestId = interestStatus?.received?.id;
  const isConnected =
    interestStatus?.isConnected ?? profile?.isConnected ?? false;
  const sentInterestStatus = interestStatus?.sent?.status?.toUpperCase() ?? "";
  const receivedInterestStatus =
    interestStatus?.received?.status?.toUpperCase() ?? "";

  const hasSentInterest = sentInterestStatus === "PENDING";
  const hasReceivedInterest = receivedInterestStatus === "PENDING";
  const hasAcceptedInterest =
    isConnected ||
    sentInterestStatus === "ACCEPTED" ||
    receivedInterestStatus === "ACCEPTED";

  const viewLogged = useRef(false);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [localSaved, setLocalSaved] = useState<boolean | null>(null);

  const isSaved = localSaved ?? Boolean(profile?.isSaved);
  // Chat unlocks only once the users are connected (interest accepted).
  const canMessage = Boolean(profile?.isConnected) || hasAcceptedInterest;

  const photos = useMemo(() => getProfilePhotos(profile ?? {}), [profile]);

  const name = getDisplayName(profile ?? {});

  useEffect(() => {
    viewLogged.current = false;
    // Reset local UI state when viewing a different profile.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time local state reset on profile change
    setLocalSaved(null);
    setPhotoIndex(0);
  }, [profileId]);

  useEffect(() => {
    if (!profileId || viewLogged.current) return;
    viewLogged.current = true;
    void interactionsApi
      .log({
        targetUserId: profileId,
        interactionType: "VIEW",
        metadata: { source: "profile" },
      })
      .catch(() => undefined);
  }, [profileId]);

  const goBack = () => {
    navigateBack(router);
  };

  const handleToggleSave = () => {
    if (!profileId || saveProfile.isPending || unsaveProfile.isPending) return;
    selectionHaptic();
    const next = !isSaved;
    setLocalSaved(next);

    const mutation = next ? saveProfile : unsaveProfile;
    mutation.mutate(profileId, {
      // onSuccess: () => notify(next ? "Profile saved" : "Removed from saved"),
      onError: () => {
        setLocalSaved(!next);
        // notify("Could not update saved status");
      },
    });
  };

  const handleSendInterest = () => {
    if (!profileId) return;
    if (sendInterest.isPending) return;

    sendInterest.mutate(profileId, {
      onSuccess: () => {
        successNotificationHaptic();
        void profileQuery.refetch();
        void interestStatusQuery.refetch();
        notify(
          "Interest sent",
          `${name.split(" ")[0]} will be notified. You can start chatting once they accept.`,
        );
      },
      onError: (err: Error) => {
        const msg = err?.message ?? "";
        const status = (err as { status?: number } | undefined)?.status;
        if (status === 409 || /already|duplicate|conflict/i.test(msg)) {
          void profileQuery.refetch();
          void interestStatusQuery.refetch();
          notify(
            "Already sent",
            "You have already sent interest to this person.",
          );
        } else {
          errorNotificationHaptic();
          notify("Could not send interest", msg || "Please try again later.");
        }
      },
    });
  };

  const handleRespondInterest = (
    action: "accept" | "reject",
    interestId: string,
  ) => {
    if (!interestId || respondInterest.isPending) return;
    respondInterest.mutate(
      { interestId, action },
      {
        onSuccess: () => {
          successNotificationHaptic();
          void profileQuery.refetch();
          void interestStatusQuery.refetch();
          void receivedInterestsQuery.refetch();
          notify(
            action === "accept" ? "Interest accepted" : "Interest declined",
            action === "accept"
              ? "You are now connected and can start chatting."
              : "They will not be notified.",
          );
        },
        onError: (err: Error) => {
          errorNotificationHaptic();
          notify("Could not respond", err?.message ?? "Please try again.");
        },
      },
    );
  };

  const onPhotoScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width <= 0) return;
    const next = Math.round(e.nativeEvent.contentOffset.x / width);
    if (next !== photoIndex) setPhotoIndex(next);
  };

  const renderHeader = (overPhoto: boolean) => (
    <View
      pointerEvents="box-none"
      style={{ position: "absolute", top: 0, left: 0, right: 0, zIndex: 100 }}
    >
      {overPhoto ? (
        <LinearGradient
          pointerEvents="none"
          colors={["rgba(0,0,0,0.5)", "rgba(0,0,0,0)"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      ) : null}

      <View
        pointerEvents="box-none"
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.xs,
          paddingTop: insets.top + spacing.xs,
          paddingHorizontal: spacing.md,
          paddingBottom: spacing.lg,
        }}
      >
        <IconButton
          icon="chevron-back-outline"
          tone="glass"
          iconColor={colors.primary}
          size={44}
          accessibilityLabel="Go back"
          onPress={goBack}
        />
        <View style={{ flex: 1 }} />
        {profile ? (
          <>
            {/* <IconButton
              icon="ellipsis-vertical-outline"
              tone="glass"
              iconColor={colors.primar
              size={44}
              accessibilityLabel="More options"
              onPress={() => notify("More options coming soon")}
            /> */}
            <IconButton
              icon={isSaved ? "bookmark" : "bookmark-outline"}
              tone="glass"
              iconColor={colors.primary}
              size={44}
              accessibilityLabel={
                isSaved ? "Remove from saved" : "Save profile"
              }
              onPress={handleToggleSave}
            />
          </>
        ) : null}
      </View>
    </View>
  );

  if (profileQuery.isPending) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        {renderHeader(false)}
        <View
          style={{ padding: spacing.lg, gap: spacing.md, marginTop: ms(320) }}
        >
          <Skeleton width="64%" height={ms(24)} />
          <Skeleton width="42%" height={ms(16)} />
          <Skeleton height={ms(110)} radius={radii.lg} />
          <Skeleton height={ms(110)} radius={radii.lg} />
        </View>
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        {renderHeader(false)}
        <View
          style={{ flex: 1, justifyContent: "center", padding: spacing.lg }}
        >
          <EmptyState
            icon={
              profileQuery.isError ? "cloud-offline-outline" : "person-outline"
            }
            title={
              profileQuery.isError
                ? "Could not load profile"
                : "Profile unavailable"
            }
            message={
              profileQuery.isError
                ? "Check your connection and try again."
                : "This member profile may no longer be available."
            }
            actionLabel={profileQuery.isError ? "Try again" : "Go back"}
            onAction={() =>
              profileQuery.isError ? void profileQuery.refetch() : goBack()
            }
          />
        </View>
      </View>
    );
  }

  // Apply formatValue to raw strings before joining them
  const locationText = [profile.city, profile.state, profile.country]
    .map(formatValue)
    .filter(Boolean)
    .join(", ");

  const workLocationText = [profile.workCity, profile.workState]
    .map(formatValue)
    .filter(Boolean)
    .join(", ");

  const basicRows = toDetailRows([
    ["Age", profile.age ? `${profile.age} yrs` : undefined],
    ["Gender", profile.gender],
    ["Marital status", profile.maritalStatus],
    ["Height", profile.height],
    ["Location", locationText],
  ]);

  const backgroundRows = toDetailRows([
    ["Religion", profile.religion],
    ["Caste", profile.caste],
    ["Sub-caste", profile.subCaste],
    ["Mother tongue", profile.motherTongue],
    ["Star sign", profile.starSign],
  ]);

  const careerRows = toDetailRows([
    ["Education", profile.education],
    ["Employed in", profile.employedIn],
    ["Profession", profile.occupation],
    ["Annual income", profile.annualIncome ?? undefined],
    ["Work location", workLocationText],
  ]);

  const familyRows = toDetailRows([
    ["Family type", profile.familyType],
    ["Family status", profile.familyStatus],
    [
      "Children",
      profile.childrenCount !== undefined
        ? String(profile.childrenCount)
        : undefined,
    ],
  ]);

  const lifestyleRows = toDetailRows([
    ["Diet", profile.diet],
    ["Smoking", profile.smoke],
    ["Drinking", profile.drink],
    ["Pets", profile.pets],
  ]);

  const firstName = name.split(" ")[0] || "Member";

  // ---- layout numbers ----
  const imageHeight = ms(380);
  const AVATAR = ms(84);
  const OVERLAP = ms(30); // how far the content card rises over the photo

  // Floating footer. On iOS the home-indicator area is already empty,
  // so we reuse part of it instead of stacking extra space on top.
  const ACTION_SIZE = ms(52);
  const footerBottom =
    Platform.OS === "ios"
      ? Math.max(insets.bottom - 12, spacing.md)
      : Math.max(insets.bottom, spacing.md);
  const footerHeight = ACTION_SIZE + spacing.sm * 2 + 2; // bar + border
  const scrollBottomSpace = footerHeight + footerBottom + spacing.lg;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {renderHeader(true)}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: scrollBottomSpace }}
        refreshControl={
          <RefreshControl
            refreshing={profileQuery.isRefetching}
            onRefresh={() => void profileQuery.refetch()}
            tintColor={colors.primary}
            colors={[colors.primary]}
            progressViewOffset={insets.top + ms(56)}
          />
        }
      >
        {/* ─── CURVED PHOTO GALLERY ─── */}
        <View
          style={{
            position: "relative",
            borderBottomLeftRadius: 32,
            borderBottomRightRadius: 32,
            overflow: "hidden",
          }}
        >
          <ScrollView
            horizontal
            pagingEnabled
            nestedScrollEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={onPhotoScroll}
            style={{ height: imageHeight }}
          >
            {photos.map((photo, i) => (
              <Image
                key={`${photo}-${i}`}
                source={{ uri: photo }}
                contentFit="cover"
                transition={200}
                cachePolicy="memory-disk"
                style={{
                  width,
                  height: imageHeight,
                  backgroundColor: colors.skeleton,
                }}
              />
            ))}
            {photos.length === 0 ? (
              <Image
                source={profileImageSource(undefined, profile.gender)}
                style={{ width, height: imageHeight }}
                contentFit="cover"
              />
            ) : null}
          </ScrollView>

          {/* Soft bottom fade (smoother than a flat dark band) */}
          <LinearGradient
            pointerEvents="none"
            colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.35)"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              height: ms(110),
            }}
          />

          {photos.length > 1 ? (
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                bottom: OVERLAP + ms(12),
                left: 0,
                right: 0,
                flexDirection: "row",
                justifyContent: "center",
                gap: 6,
              }}
            >
              {photos.map((_, i) => (
                <View
                  key={i}
                  style={{
                    width: i === photoIndex ? 20 : 6,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor:
                      i === photoIndex ? "#FFF" : "rgba(255,255,255,0.4)",
                  }}
                />
              ))}
            </View>
          ) : null}

          {profile.matchPercent !== undefined ? (
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                bottom: OVERLAP + ms(12),
                right: spacing.lg,
                backgroundColor: colors.primary,
                borderRadius: radii.pill,
                paddingHorizontal: spacing.md,
                paddingVertical: ms(6),
                flexDirection: "row",
                alignItems: "center",
                gap: 4,
              }}
            >
              <Ionicons name="flame" size={ms(12)} color="#FFF" />
              <AppText
                style={{
                  fontFamily: "Poppins_600SemiBold",
                  fontSize: ms(11),
                  lineHeight: ms(16),
                  color: "#FFF",
                }}
              >
                {profile.matchPercent}% Match
              </AppText>
            </View>
          ) : null}
        </View>

        {/* ─── OVERLAPPING CONTENT ─── */}
        <View
          style={{
            paddingHorizontal: spacing.lg,
            marginTop: -OVERLAP,
            gap: spacing.lg,
          }}
        >
          {/* Identity row.
              FIX: the name column now starts BELOW the photo edge.
              Before, the top of the name sat on top of the dark photo,
              so dark text on a dark photo looked "cut off". */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "flex-start",
              gap: spacing.md,
            }}
          >
            <View
              style={{
                width: AVATAR,
                height: AVATAR,
                borderRadius: AVATAR / 2,
                borderWidth: 3,
                borderColor: colors.background,
                backgroundColor: colors.card,
                overflow: "hidden",
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.15,
                shadowRadius: 8,
                elevation: 5,
              }}
            >
              <Image
                source={
                  photos.length > 0
                    ? { uri: photos[0] }
                    : profileImageSource(undefined, profile.gender)
                }
                style={{ width: "100%", height: "100%" }}
                contentFit="cover"
              />
            </View>

            <View
              style={{
                flex: 1,
                paddingTop: OVERLAP + spacing.xs,
                gap: 2,
              }}
            >
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
              >
                <AppText
                  style={{
                    flexShrink: 1,
                    fontFamily: "Poppins_700Bold",
                    fontSize: ms(22),
                    lineHeight: ms(32),
                    color: colors.text,
                  }}
                  numberOfLines={1}
                >
                  {name}
                </AppText>
                {profile.kycStatus === "verified" && (
                  <Ionicons
                    name="checkmark-circle"
                    size={ms(20)}
                    color={colors.primary}
                  />
                )}
              </View>
              <AppText
                style={{
                  fontFamily: "Poppins_400Regular",
                  fontSize: ms(13),
                  lineHeight: ms(19),
                  color: colors.textMuted,
                }}
                numberOfLines={1}
              >
                {[formatValue(profile.occupation), formatValue(profile.city)]
                  .filter(Boolean)
                  .join(" · ")}
              </AppText>
            </View>
          </View>

          {profile.about ? (
            <View style={{ gap: spacing.sm }}>
              <AppText
                style={{
                  fontFamily: "Poppins_600SemiBold",
                  fontSize: ms(15),
                  lineHeight: ms(22),
                  color: colors.text,
                }}
              >
                About {firstName}
              </AppText>
              <View
                style={{
                  borderRadius: radii.xl,
                  borderWidth: 1,
                  borderColor: colors.cardBorder,
                  backgroundColor: colors.card,
                  padding: spacing.md,
                }}
              >
                <AppText
                  style={{
                    fontFamily: "Poppins_400Regular",
                    fontSize: ms(13),
                    lineHeight: ms(20),
                    color: colors.text,
                  }}
                >
                  {profile.about}
                </AppText>
              </View>
            </View>
          ) : null}

          <DetailCard
            title="Basic Details"
            icon="person-outline"
            rows={basicRows}
          />
          <DetailCard
            title="Background & Faith"
            icon="globe-outline"
            rows={backgroundRows}
          />
          <DetailCard
            title="Education & Career"
            icon="briefcase-outline"
            rows={careerRows}
          />
          <DetailCard title="Family" icon="people-outline" rows={familyRows} />
          <DetailCard
            title="Lifestyle"
            icon="leaf-outline"
            rows={lifestyleRows}
          />

          {profile.language?.length ? (
            <View style={{ gap: spacing.sm }}>
              <AppText
                style={{
                  fontFamily: "Poppins_600SemiBold",
                  fontSize: ms(15),
                  lineHeight: ms(22),
                  color: colors.text,
                }}
              >
                Languages
              </AppText>
              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  gap: spacing.xs,
                }}
              >
                {profile.language.map((lang) => (
                  <View
                    key={lang}
                    style={{
                      backgroundColor: isDark
                        ? colors.surface
                        : colors.background,
                      borderWidth: 1,
                      borderColor: colors.border,
                      borderRadius: radii.pill,
                      paddingHorizontal: spacing.md,
                      paddingVertical: spacing.xs,
                    }}
                  >
                    <AppText
                      style={{
                        fontFamily: "Poppins_500Medium",
                        fontSize: ms(12),
                        lineHeight: ms(18),
                        color: colors.text,
                      }}
                    >
                      {formatValue(lang)}
                    </AppText>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {profile.interests?.length ? (
            <View style={{ gap: spacing.sm }}>
              <AppText
                style={{
                  fontFamily: "Poppins_600SemiBold",
                  fontSize: ms(15),
                  lineHeight: ms(22),
                  color: colors.text,
                }}
              >
                Interests
              </AppText>
              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  gap: spacing.xs,
                }}
              >
                {profile.interests.map((interest) => (
                  <View
                    key={interest}
                    style={{
                      backgroundColor: colors.primarySoft,
                      borderRadius: radii.pill,
                      paddingHorizontal: spacing.md,
                      paddingVertical: spacing.xs,
                    }}
                  >
                    <AppText
                      style={{
                        fontFamily: "Poppins_500Medium",
                        fontSize: ms(12),
                        lineHeight: ms(18),
                        color: colors.primary,
                      }}
                    >
                      {formatValue(interest)}
                    </AppText>
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* ─── FLOATING BOTTOM ACTION BAR ─── */}
      <View
        pointerEvents="box-none"
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          paddingHorizontal: spacing.lg,
          paddingBottom: footerBottom,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.sm,
            backgroundColor: colors.card,
            paddingHorizontal: spacing.sm,
            paddingVertical: spacing.sm,
            borderRadius: radii.pill,
            borderWidth: 1,
            borderColor: colors.border,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.16,
            shadowRadius: 20,
            elevation: 12,
          }}
        >
          {/* Message button.
              FIX: static style (the old Pressable style-function was not
              applied on iOS), icon is white on the primary circle, and it is
              a fixed-size circle instead of flex:1. */}
          <TouchableOpacity
            activeOpacity={0.85}
            disabled={!canMessage}
            onPress={() => {
              if (!profileId) return;
              router.push({
                pathname: "/chat/[id]",
                params: { id: profileId },
              });
            }}
            accessibilityRole="button"
            accessibilityLabel={
              canMessage
                ? `Message ${firstName}`
                : `Message ${firstName} after you connect`
            }
            accessibilityState={{ disabled: !canMessage }}
            style={{
              width: ACTION_SIZE,
              height: ACTION_SIZE,
              borderRadius: ACTION_SIZE / 2,
              backgroundColor: canMessage ? colors.primary : colors.border,
              alignItems: "center",
              justifyContent: "center",
              shadowColor: colors.primary,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: canMessage ? 0.3 : 0,
              shadowRadius: 8,
              elevation: 6,
            }}
          >
            <Ionicons
              name="chatbubble-ellipses"
              size={ms(24)}
              color={canMessage ? "#FFFFFF" : colors.textMuted}
            />
          </TouchableOpacity>

          {/* Send Interest / Respond Interest */}
          <View style={{ flex: 1 }}>
            {hasReceivedInterest && receivedInterestId ? (
              <View
                style={{
                  flexDirection: "row",
                  gap: spacing.sm,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Button
                    title="Decline"
                    variant="danger"
                    onPress={() =>
                      handleRespondInterest("reject", receivedInterestId!)
                    }
                    disabled={respondInterest.isPending}
                    loading={respondInterest.isPending}
                    shape="pill"
                    fullWidth
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Button
                    title="Accept"
                    variant="primary"
                    onPress={() =>
                      handleRespondInterest("accept", receivedInterestId!)
                    }
                    disabled={respondInterest.isPending}
                    loading={respondInterest.isPending}
                    shape="pill"
                    fullWidth
                  />
                </View>
              </View>
            ) : (
              // {hasAcceptedInterest &&
              <Button
                title={
                  hasAcceptedInterest
                    ? "Interest Accepted"
                    : hasSentInterest
                      ? "Pending"
                      : sendInterest.isPending
                        ? "Sending…"
                        : "Send Interest"
                }
                disabled={
                  hasSentInterest ||
                  hasAcceptedInterest ||
                  sendInterest.isPending
                }
                loading={sendInterest.isPending}
                onPress={handleSendInterest}
                shape="pill"
              />
            )}
          </View>
        </View>
      </View>
    </View>
  );
}
