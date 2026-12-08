import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { interactionsApi } from "@/api/interactions";
import {
  useProfileById,
  useSaveProfile,
  useSendInterest,
  useUnsaveProfile,
} from "@/api/profile/hooks/useProfile";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { IconButton, type IconName } from "@/components/ui/IconButton";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAppTheme } from "@/theme/useAppTheme";
import { getDisplayName, formatValue } from "@/utils/format";
import { navigateBack } from "@/utils/navigation";
import { selectionHaptic, successNotificationHaptic } from "@/utils/haptic";
import { notify } from "@/utils/notify";
import { getProfilePhotos } from "@/utils/profile";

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
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const profileId = Array.isArray(params.id)
    ? (params.id[0] ?? "")
    : (params.id ?? "");

  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, spacing, radii, ms, width, isDark } = useAppTheme();

  const profileQuery = useProfileById(profileId);
  const sendInterest = useSendInterest();
  const saveProfile = useSaveProfile();
  const unsaveProfile = useUnsaveProfile();

  const profile = profileQuery.data;
  const viewLogged = useRef(false);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [localSaved, setLocalSaved] = useState<boolean | null>(null);
  const [interestSent, setInterestSent] = useState(false);

  const isSaved = localSaved ?? Boolean(profile?.isSaved);
  const hasSentInterest =
    interestSent ||
    profile?.interestStatus === "PENDING" ||
    profile?.interestStatus === "ACCEPTED";

  const photos = useMemo(() => getProfilePhotos(profile ?? {}), [profile]);

  const name = getDisplayName(profile ?? {});

  useEffect(() => {
    viewLogged.current = false;
    setLocalSaved(null);
    setInterestSent(false);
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
      onSuccess: () => notify(next ? "Profile saved" : "Removed from saved"),
      onError: () => {
        setLocalSaved(!next);
        notify("Could not update saved status");
      },
    });
  };

  const handleSendInterest = () => {
    if (!profileId || hasSentInterest || sendInterest.isPending) return;
    sendInterest.mutate(profileId, {
      onSuccess: () => {
        successNotificationHaptic();
        setInterestSent(true);
        notify("Interest sent", `We will notify ${name.split(" ")[0]}.`);
      },
      onError: () => notify("Could not send interest"),
    });
  };

  const onPhotoScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width <= 0) return;
    const next = Math.round(e.nativeEvent.contentOffset.x / width);
    if (next !== photoIndex) setPhotoIndex(next);
  };

  const header = (
    <View
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.xs,
        paddingTop: insets.top + spacing.md,
        paddingHorizontal: spacing.md,
        paddingBottom: spacing.md,
        backgroundColor: colors.overlay,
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
          <IconButton
            icon="ellipsis-vertical-outline"
            tone="glass"
            iconColor={colors.primary}
            size={44}
            accessibilityLabel="More options"
            onPress={() => notify("More options coming soon")}
          />
          <IconButton
            icon={isSaved ? "bookmark" : "bookmark-outline"}
            tone="glass"
            iconColor={colors.primary}
            size={44}
            accessibilityLabel={isSaved ? "Remove from saved" : "Save profile"}
            onPress={handleToggleSave}
          />
        </>
      ) : null}
    </View>
  );

  if (profileQuery.isPending) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        {header}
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
        {header}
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
    ["Annual income", profile.annualIncome],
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
  const imageHeight = ms(380);
  const overlap = ms(40);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {header}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: ms(140) }} // Extra space for the floating footer
        refreshControl={
          <RefreshControl
            refreshing={profileQuery.isRefetching}
            onRefresh={() => void profileQuery.refetch()}
            tintColor={colors.primary}
            colors={[colors.primary]}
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
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={onPhotoScroll}
            style={{ height: imageHeight }}
          >
            {photos.map((photo) => (
              <Image
                key={photo}
                source={{ uri: photo }}
                contentFit="cover"
                transition={200}
                style={{
                  width,
                  height: imageHeight,
                  backgroundColor: colors.skeleton,
                }}
              />
            ))}
            {photos.length === 0 ? (
              <View
                style={{
                  width,
                  height: imageHeight,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: colors.primarySoft,
                }}
              >
                <Ionicons
                  name="person-outline"
                  size={ms(72)}
                  color={colors.primary}
                />
              </View>
            ) : null}
          </ScrollView>

          <View
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              height: 80,
              backgroundColor: "rgba(0,0,0,0.2)",
            }}
          />

          {photos.length > 1 ? (
            <View
              style={{
                position: "absolute",
                bottom: ms(overlap + 12),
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
              style={{
                position: "absolute",
                bottom: ms(overlap + 12),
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
            marginTop: -ms(30),
            gap: spacing.lg,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "flex-end",
              gap: spacing.md,
            }}
          >
            <View
              style={{
                width: ms(84),
                height: ms(84),
                borderRadius: ms(42),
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
              {photos.length > 0 ? (
                <Image
                  source={{ uri: photos[0] }}
                  style={{ width: "100%", height: "100%" }}
                  contentFit="cover"
                />
              ) : (
                <View
                  style={{
                    flex: 1,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <AppText
                    style={{
                      fontFamily: "Poppins_700Bold",
                      fontSize: ms(28),
                      color: colors.primary,
                    }}
                  >
                    {firstName[0]}
                  </AppText>
                </View>
              )}
            </View>

            <View style={{ flex: 1, gap: 2, paddingBottom: spacing.sm }}>
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
              >
                <AppText
                  style={{
                    fontFamily: "Poppins_700Bold",
                    fontSize: ms(24),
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
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          paddingHorizontal: spacing.lg,
          paddingBottom: Math.max(insets.bottom, spacing.xxl),
          backgroundColor: "transparent",
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.md,
            backgroundColor: colors.card,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
            borderRadius: radii.pill,
            borderWidth: 1,
            borderColor: colors.border,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.2,
            shadowRadius: 24,
            elevation: 12,
          }}
        >
          {/* Message Button */}
          <Pressable
            onPress={() => {
              if (!profileId) return;
              router.push({
                pathname: "/chat/[id]",
                params: { id: profileId },
              });
            }}
            accessibilityRole="button"
            accessibilityLabel={`Message ${firstName}`}
            style={({ pressed }) => ({
              flex: 1,
              width: ms(60),
              height: ms(60),
              borderRadius: ms(30),
              backgroundColor: colors.primary,
              alignItems: "center",
              justifyContent: "center",
              opacity: pressed ? 0.85 : 1,
              shadowColor: colors.primary,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: 6,
            })}
          >
            <Ionicons
              name="chatbubble-ellipses"
              size={ms(28)}
              color={colors.primary}
            />
          </Pressable>

          {/* Send Interest Button */}
          <View style={{ flex: 1 }}>
            <Button
              title={
                hasSentInterest
                  ? "Interest Sent"
                  : sendInterest.isPending
                    ? "Sending…"
                    : "Send Interest"
              }
              disabled={hasSentInterest}
              loading={sendInterest.isPending}
              onPress={handleSendInterest}
              shape="pill"
            />
          </View>
        </View>
      </View>
    </View>
  );
}
