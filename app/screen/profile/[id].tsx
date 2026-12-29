import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Platform,
  Pressable,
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
import { PhotoDots } from "@/components/profile/PhotoDots";
import { AppIcon, type AppIconName } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { HEADER_BUTTON_SIZE, IconButton } from "@/components/ui/IconButton";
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
import { PhotoViewer } from "@/components/ui/PhotoViewer";
import { profileImageSource } from "@/utils/image";

type DetailRow = [string, string];
type Fact = { icon: AppIconName; text: string };

/* ───────────────────────── Small building blocks ───────────────────────── */

function SectionHeader({ title, icon }: { title: string; icon?: AppIconName }) {
  const { colors, spacing, ms } = useAppTheme();
  return (
    <View
      style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}
    >
      {icon ? (
        <View
          style={{
            width: ms(36),
            height: ms(36),
            borderRadius: ms(18),
            backgroundColor: colors.primarySoft,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <AppIcon name={icon} size={ms(22)} />
        </View>
      ) : null}
      <AppText
        style={{
          fontFamily: "Poppins_600SemiBold",
          fontSize: ms(16),
          lineHeight: ms(24),
          color: colors.text,
        }}
      >
        {title}
      </AppText>
    </View>
  );
}

function DetailCard({
  title,
  icon,
  rows,
}: {
  title: string;
  icon: AppIconName;
  rows: DetailRow[];
}) {
  const { colors, spacing, radii, ms } = useAppTheme();
  if (rows.length === 0) return null;

  return (
    <View style={{ gap: spacing.sm }}>
      <SectionHeader title={title} icon={icon} />

      <View
        style={{
          borderRadius: radii.xl,
          borderWidth: 1,
          borderColor: colors.cardBorder,
          backgroundColor: colors.card,
          paddingHorizontal: spacing.md,
          overflow: "hidden",
        }}
      >
        {rows.map(([label, value], index) => (
          <View
            key={label}
            style={{
              flexDirection: "row",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: spacing.md,
              paddingVertical: spacing.sm + 2,
              borderTopWidth: index === 0 ? 0 : StyleSheet.hairlineWidth,
              borderTopColor: colors.border,
            }}
          >
            <AppText
              style={{
                flex: 2,
                fontFamily: "Poppins_400Regular",
                fontSize: ms(13),
                lineHeight: ms(20),
                color: colors.textMuted,
              }}
            >
              {label}
            </AppText>
            <AppText
              style={{
                flex: 3,
                textAlign: "right",
                fontFamily: "Poppins_500Medium",
                fontSize: ms(13),
                lineHeight: ms(20),
                color: colors.text,
              }}
            >
              {value}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

function ChipGroup({
  title,
  icon,
  items,
  tone,
}: {
  title: string;
  icon: AppIconName;
  items: string[];
  tone: "soft" | "outline";
}) {
  const { colors, spacing, radii, ms, isDark } = useAppTheme();
  if (items.length === 0) return null;

  return (
    <View style={{ gap: spacing.sm }}>
      <SectionHeader title={title} icon={icon} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.xs }}>
        {items.map((item) => (
          <View
            key={item}
            style={{
              backgroundColor:
                tone === "soft"
                  ? colors.primarySoft
                  : isDark
                    ? colors.surface
                    : colors.card,
              borderWidth: tone === "soft" ? 0 : 1,
              borderColor: colors.border,
              borderRadius: radii.pill,
              paddingHorizontal: spacing.md,
              paddingVertical: ms(7),
            }}
          >
            <AppText
              style={{
                fontFamily: "Poppins_500Medium",
                fontSize: ms(12),
                lineHeight: ms(18),
                color: tone === "soft" ? colors.primary : colors.text,
              }}
            >
              {item}
            </AppText>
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

/* ───────────────────────────────── Screen ───────────────────────────────── */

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
  const { colors, spacing, radii, ms, width } = useAppTheme();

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
  // False once the content sheet has scrolled up under the header buttons.
  const [headerOnPhoto, setHeaderOnPhoto] = useState(true);
  const [viewerOpen, setViewerOpen] = useState(false);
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
      onError: () => {
        setLocalSaved(!next);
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

  /* ───── layout numbers ───── */
  const imageHeight = Math.min(ms(470), width * 1.2);
  const SHEET_RADIUS = 28;
  const OVERLAP = ms(36); // how far the content sheet rises over the photo

  const ACTION_SIZE = ms(52);
  const footerBottom =
    Platform.OS === "ios"
      ? Math.max(insets.bottom - 12, spacing.md)
      : Math.max(insets.bottom, spacing.md);
  const footerHeight = ACTION_SIZE + spacing.sm * 2 + 2;
  const scrollBottomSpace = footerHeight + footerBottom + spacing.xl;

  const onPageScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const sheetTop = imageHeight - OVERLAP - e.nativeEvent.contentOffset.y;
    const buttonMiddle =
      insets.top + spacing.xs + ms(HEADER_BUTTON_SIZE) / 2;
    const next = sheetTop > buttonMiddle;
    if (next !== headerOnPhoto) setHeaderOnPhoto(next);
  };

  const headerIconColor = headerOnPhoto ? "#FFFFFF" : colors.text;

  const renderHeader = () => (
    <View
      pointerEvents="box-none"
      style={{ position: "absolute", top: 0, left: 0, right: 0, zIndex: 100 }}
    >
      <View
        pointerEvents="box-none"
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.xs,
          paddingTop: insets.top + spacing.xs,
          paddingHorizontal: spacing.md,
        }}
      >
        <IconButton
          tone={headerOnPhoto ? "photo" : "surface"}
          accessibilityLabel="Go back"
          onPress={goBack}
        >
          <AppIcon name="back" size={ms(24)} color={headerIconColor} />
        </IconButton>
        <View style={{ flex: 1 }} />
        {profile ? (
          <IconButton
            tone={headerOnPhoto ? "photo" : "surface"}
            accessibilityLabel={isSaved ? "Remove from saved" : "Save profile"}
            onPress={handleToggleSave}
          >
            <AppIcon
              name={isSaved ? "bookmark-filled" : "bookmark"}
              size={ms(24)}
              color={headerIconColor}
            />
          </IconButton>
        ) : null}
      </View>
    </View>
  );

  /* ───── loading state ───── */
  if (profileQuery.isPending) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        {renderHeader()}
        <Skeleton width="100%" height={imageHeight} radius={0} />
        <View
          style={{
            marginTop: -OVERLAP,
            borderTopLeftRadius: SHEET_RADIUS,
            borderTopRightRadius: SHEET_RADIUS,
            backgroundColor: colors.background,
            padding: spacing.lg,
            gap: spacing.md,
          }}
        >
          <Skeleton width="60%" height={ms(26)} />
          <Skeleton width="40%" height={ms(16)} />
          <View style={{ flexDirection: "row", gap: spacing.xs }}>
            <Skeleton width={ms(90)} height={ms(32)} radius={radii.pill} />
            <Skeleton width={ms(110)} height={ms(32)} radius={radii.pill} />
            <Skeleton width={ms(80)} height={ms(32)} radius={radii.pill} />
          </View>
          <Skeleton height={ms(110)} radius={radii.xl} />
          <Skeleton height={ms(150)} radius={radii.xl} />
        </View>
      </View>
    );
  }

  /* ───── empty / error state ───── */
  if (!profile) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        {renderHeader()}
        <View
          style={{ flex: 1, justifyContent: "center", padding: spacing.lg }}
        >
          <EmptyState
            appIcon={profileQuery.isError ? "offline" : "people"}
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

  /* ───── derived display data ───── */
  const locationText = [profile.city, profile.state]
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
  const isVerified = profile.kycStatus === "verified";

  const subtitle = [formatValue(profile.occupation), formatValue(profile.city)]
    .filter(Boolean)
    .join(" · ");

  // Quick facts: the most useful things, visible without scrolling
  const facts: Fact[] = (
    [
      {
        icon: "calendar",
        text: profile.age ? `${profile.age} yrs` : "",
      },
      { icon: "height", text: formatValue(profile.height) },
      { icon: "rings", text: formatValue(profile.maritalStatus) },
      { icon: "faith", text: formatValue(profile.religion) },
      { icon: "education", text: formatValue(profile.education) },
    ] as Fact[]
  ).filter((f) => f.text.length > 0);

  const languages = (profile.language ?? []).map(formatValue).filter(Boolean);
  const interests = (profile.interests ?? []).map(formatValue).filter(Boolean);

  const showPhotoDots = photos.length > 1;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {renderHeader()}

      <ScrollView
        showsVerticalScrollIndicator={false}
        onScroll={onPageScroll}
        scrollEventThrottle={32}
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
        {/* ─── HERO: photo gallery with name on top of the photo ─── */}
        <View style={{ height: imageHeight }}>
          <ScrollView
            horizontal
            pagingEnabled
            nestedScrollEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={onPhotoScroll}
            scrollEventThrottle={32}
            style={{ height: imageHeight }}
          >
            {photos.map((photo, i) => (
              <Pressable
                key={`${photo}-${i}`}
                accessibilityRole="imagebutton"
                accessibilityLabel="View photo full screen"
                onPress={() => {
                  setPhotoIndex(i);
                  setViewerOpen(true);
                }}
              >
                <Image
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
              </Pressable>
            ))}
            {photos.length === 0 ? (
              <Image
                source={profileImageSource(undefined, profile.gender)}
                style={{ width, height: imageHeight }}
                contentFit="cover"
              />
            ) : null}
          </ScrollView>

          <PhotoViewer
            visible={viewerOpen}
            photos={photos}
            initialIndex={photoIndex}
            gender={profile.gender}
            onClose={() => setViewerOpen(false)}
          />

          {/* Top shade so the header buttons stay readable */}
          <LinearGradient
            pointerEvents="none"
            colors={["rgba(0,0,0,0.45)", "rgba(0,0,0,0)"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: insets.top + ms(110),
            }}
          />

          {/* Bottom shade so the name is readable on any photo */}
          <LinearGradient
            pointerEvents="none"
            colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.72)"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              height: ms(240),
            }}
          />

          {/* Photo position, centred between the two header buttons */}
          {showPhotoDots ? (
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                top: insets.top + spacing.xs,
                left: 0,
                right: 0,
                height: ms(HEADER_BUTTON_SIZE),
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <PhotoDots count={photos.length} index={photoIndex} />
            </View>
          ) : null}

          {/* Name block, sits on the photo */}
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              left: spacing.lg,
              right: spacing.lg,
              bottom: OVERLAP + spacing.md,
              gap: 4,
            }}
          >
            {profile.matchPercent !== undefined ? (
              <View
                style={{
                  alignSelf: "flex-start",
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  backgroundColor: colors.primary,
                  borderRadius: radii.pill,
                  paddingHorizontal: spacing.sm,
                  paddingVertical: ms(4),
                  marginBottom: spacing.xs,
                }}
              >
                <AppIcon
                  name="flame"
                  size={ms(14)}
                  color="#FFFFFF"
                />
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

            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
            >
              <AppText
                style={{
                  flexShrink: 1,
                  fontFamily: "Poppins_700Bold",
                  fontSize: ms(26),
                  lineHeight: ms(36),
                  color: "#FFFFFF",
                  textShadowColor: "rgba(0,0,0,0.35)",
                  textShadowOffset: { width: 0, height: 1 },
                  textShadowRadius: 4,
                }}
                numberOfLines={1}
              >
                {name}
              </AppText>
              {isVerified ? (
                <AppIcon
                  name="verified"
                  size={ms(26)}
                  color="#FFFFFF"
                  accent={colors.accent}
                />
              ) : null}
            </View>

            {subtitle ? (
              <AppText
                style={{
                  fontFamily: "Poppins_400Regular",
                  fontSize: ms(14),
                  lineHeight: ms(20),
                  color: "rgba(255,255,255,0.9)",
                }}
                numberOfLines={1}
              >
                {subtitle}
              </AppText>
            ) : null}
          </View>
        </View>

        {/* ─── CONTENT SHEET: rises over the photo ─── */}
        <View
          style={{
            marginTop: -OVERLAP,
            backgroundColor: colors.background,
            borderTopLeftRadius: SHEET_RADIUS,
            borderTopRightRadius: SHEET_RADIUS,
            paddingTop: spacing.lg,
            paddingHorizontal: spacing.lg,
            gap: spacing.lg,
          }}
        >
          {/* Quick facts: scrollable chips */}
          {facts.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: spacing.xs }}
              style={{ marginHorizontal: -spacing.lg }}
              contentInset={{ left: spacing.lg, right: spacing.lg }}
            >
              <View style={{ width: spacing.lg - spacing.xs }} />
              {facts.map((f) => (
                <View
                  key={f.text}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                    backgroundColor: colors.card,
                    borderWidth: 1,
                    borderColor: colors.cardBorder,
                    borderRadius: radii.pill,
                    paddingHorizontal: spacing.md,
                    paddingVertical: ms(8),
                  }}
                >
                  <AppIcon name={f.icon} size={ms(18)} />
                  <AppText
                    style={{
                      fontFamily: "Poppins_500Medium",
                      fontSize: ms(12),
                      lineHeight: ms(18),
                      color: colors.text,
                    }}
                    numberOfLines={1}
                  >
                    {f.text}
                  </AppText>
                </View>
              ))}
              <View style={{ width: spacing.lg - spacing.xs }} />
            </ScrollView>
          ) : null}

          {/* About */}
          {profile.about ? (
            <View style={{ gap: spacing.sm }}>
              <SectionHeader
                title={`About ${firstName}`}
                icon="quote"
              />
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
                    fontSize: ms(14),
                    lineHeight: ms(22),
                    color: colors.text,
                  }}
                >
                  {profile.about}
                </AppText>
              </View>
            </View>
          ) : null}

          <DetailCard
            title="Basic details"
            icon="id-card"
            rows={basicRows}
          />
          <DetailCard
            title="Education & career"
            icon="work"
            rows={careerRows}
          />
          <DetailCard
            title="Background & faith"
            icon="faith"
            rows={backgroundRows}
          />
          <DetailCard title="Family" icon="family" rows={familyRows} />
          <DetailCard
            title="Lifestyle"
            icon="lifestyle"
            rows={lifestyleRows}
          />

          <ChipGroup
            title="Languages"
            icon="language"
            items={languages}
            tone="outline"
          />
          <ChipGroup
            title="Interests"
            icon="interests"
            items={interests}
            tone="soft"
          />
        </View>
      </ScrollView>

      {/* ─── FLOATING ACTION BAR ─── */}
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
            backgroundColor: colors.card,
            padding: spacing.sm,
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
          {hasAcceptedInterest ? (
            // Connected: one clear, wide message button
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
                height: ACTION_SIZE,
                borderRadius: ACTION_SIZE / 2,
                backgroundColor: canMessage ? colors.primary : colors.border,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: spacing.xs,
              }}
            >
              <AppIcon
                name="chat"
                size={ms(22)}
                color={canMessage ? "#FFFFFF" : colors.textMuted}
                accent={canMessage ? "#FFFFFF" : colors.textMuted}
              />
              <AppText
                style={{
                  fontFamily: "Poppins_600SemiBold",
                  fontSize: ms(15),
                  lineHeight: ms(22),
                  color: canMessage ? "#FFFFFF" : colors.textMuted,
                }}
              >
                Message {firstName}
              </AppText>
            </TouchableOpacity>
          ) : hasReceivedInterest && receivedInterestId ? (
            // They sent you interest: accept or decline
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              <View style={{ flex: 1 }}>
                <Button
                  title="Decline"
                  variant="outline"
                  onPress={() =>
                    handleRespondInterest("reject", receivedInterestId)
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
                    handleRespondInterest("accept", receivedInterestId)
                  }
                  disabled={respondInterest.isPending}
                  loading={respondInterest.isPending}
                  shape="pill"
                  fullWidth
                />
              </View>
            </View>
          ) : (
            // Default: send interest, or show pending
            <Button
              title={
                hasSentInterest
                  ? "Interest sent · Pending"
                  : sendInterest.isPending
                    ? "Sending…"
                    : `Send interest to ${firstName}`
              }
              disabled={hasSentInterest || sendInterest.isPending}
              loading={sendInterest.isPending}
              onPress={handleSendInterest}
              shape="pill"
              fullWidth
            />
          )}
        </View>
      </View>
    </View>
  );
}
