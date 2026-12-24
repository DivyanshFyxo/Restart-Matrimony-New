import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useMemo, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  Share,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  ProfileBioCard,
  ProfileCompletionCard,
  ProfileDetailsCard,
  ProfileHero,
  ProfileTopBar,
  ProfileInterestsCard,
  ProfileLifestyleCard,
  ProfilePhotosCard,
  ProfileRestartMeter,
  type ProfileDetailItem,
  type ProfileInterestItem,
  type ProfileLifestyleItem,
} from "@/components/profile";
import { AppText } from "@/components/ui/AppText";
import type { IconName } from "@/components/ui/IconButton";
import { Reveal } from "@/components/ui/Reveal";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  useInteractionStats,
  useMyProfile as useServerProfile,
  useRestartMeter,
} from "@/api/profile/hooks/useProfile";
import { useAuthStore } from "@/store/authStore";
import { useSideNavStore } from "@/store/sideNavStore";
import { useAppTheme } from "@/theme/useAppTheme";
import { getDisplayName } from "@/utils/format";
import { selectionHaptic } from "@/utils/haptic";
import {
  computeProfileStrength,
  type ProfileSectionId,
} from "@/utils/profileStrength";
import { getProfilePhotos } from "@/utils/profile";
import {
  formatBloodGroup,
  formatEmployedIn,
  humanize,
} from "@/utils/profileView";

// ─── Constants ────────────────────────────────────────────────────────────────

const INTEREST_ICONS: Record<string, IconName> = {
  Photography: "camera-outline",
  Shopping: "bag-handle-outline",
  Karaoke: "musical-notes-outline",
  Yoga: "body-outline",
  Tennis: "basketball-outline",
  Cooking: "restaurant-outline",
  Run: "walk-outline",
  Swimming: "water-outline",
  Traveling: "airplane-outline",
  Extreme: "flash-outline",
  Music: "musical-notes-outline",
  "Video games": "game-controller-outline",
  Art: "brush-outline",
  Reading: "book-outline",
  Fitness: "barbell-outline",
  Dance: "musical-note-outline",
  Dancing: "musical-note-outline",
};

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const DEFAULT_COVER: [string, string] = ["#2E1065", "#7C3AED"];

type UpdateScreen =
  | "basicInfo"
  | "LocationInfo"
  | "physicalInfo"
  | "ReligionInfo"
  | "careerLocationInfo"
  | "FamilyInfo"
  | "aboutMeinfo"
  | "lifeStyleInfo"
  | "intrestInfo"
  | "gellery";

type DetailSection = {
  title: string;
  icon: IconName;
  /** Update screen its pencil opens. */
  screen: UpdateScreen;
  emptyText: string;
  items: ProfileDetailItem[];
};

/** "2003-12-19…" -> "19 Dec 2003", without time zone shifts. */
function formatDob(value?: string): string {
  const [, year, month, day] = value?.match(/^(\d{4})-(\d{2})-(\d{2})/) ?? [];
  const name = MONTHS[Number(month) - 1];
  return name ? `${Number(day)} ${name} ${year}` : (value ?? "");
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function ProfileScreen() {
  const { colors, spacing, ms, radii, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { height: windowHeight } = useWindowDimensions();

  const authUser = useAuthStore((state) => state.user);
  const openSideNav = useSideNavStore((state) => state.openSideNav);
  const [heroScrolledPast, setHeroScrolledPast] = useState(false);

  const serverQuery = useServerProfile({ retry: 1 });
  const server = serverQuery.data;

  const statsQuery = useInteractionStats();

  const meterQuery = useRestartMeter();
  const meter = meterQuery.data;

  // ── Merged values ───────────────────────────────────────────────────────────
  const serverName = getDisplayName(server ?? {});

  const name = serverName || authUser?.name?.trim() || "Your profile";
  const age = server?.age;
  const city = server?.city;
  const state = server?.state;
  const occupation = server?.occupation;
  const heightText =
    server?.height !== undefined ? String(server.height) : undefined;
  const education = server?.education;
  const about = server?.about ?? server?.bio;
  // Recalculated from the filled-in fields, so it moves as soon as a step is saved
  // (the API value only refreshes once the backend re-scores the profile).
  const strength = useMemo(() => computeProfileStrength(server), [server]);
  const completion = server ? strength.percent : 0;
  const kycVerified = server?.kycStatus === "verified";
  const maritalStatus = server?.maritalStatus;
  const photos = getProfilePhotos(server ?? {});

  const interests: ProfileInterestItem[] = server?.interests?.length
    ? server.interests.map((label) => ({
        icon: INTEREST_ICONS[label] ?? "heart-outline",
        label,
      }))
    : [];
  const gender = server?.gender;
  const phone = server?.phoneNumber;
  const email = server?.email;

  // Check if required fields for hiding completion card at 90+ are complete
  const profilePic = server?.profilePhoto;
  const galleryPhotos = server?.photos ?? server?.galleryPictures ?? [];
  const hasRequiredFields =
    !!gender &&
    !!server?.dateOfBirth &&
    !!email &&
    !!maritalStatus &&
    !!profilePic &&
    galleryPhotos.length >= 3;

  // Hide completion card when 90+ AND all required fields are complete
  const shouldShowCompletionCard = server && (completion < 90 || !hasRequiredFields);

  const weightText =
    server?.weight != null && String(server.weight).trim()
      ? `${server.weight} kg`
      : "";
  const siblingsText =
    server?.numberOfSiblings != null ? String(server.numberOfSiblings) : "";
  // Avoid repeating the family note in the About card when it is the bio fallback.
  const aboutFamilyText =
    server?.aboutFamily && server.aboutFamily !== about
      ? server.aboutFamily
      : "";

  // The same groups, names and icons as the edit forms.
  const detailSections: DetailSection[] = [
    {
      title: "Basic info",
      icon: "person-outline",
      screen: "basicInfo",
      emptyText: "Add your date of birth and marital status.",
      items: [
        {
          icon: "calendar-outline",
          label: "Date of birth",
          value: formatDob(server?.dateOfBirth),
        },
        {
          icon: "diamond-outline",
          label: "Marital status",
          value: humanize(maritalStatus) ?? "",
        },
        {
          icon: "person-add-outline",
          label: "Profile created by",
          value: humanize(server?.profileCreatedBy) ?? "",
        },
      ],
    },
    {
      title: "Location",
      icon: "location-outline",
      screen: "LocationInfo",
      emptyText: "Add your pincode, state and city.",
      items: [
        { icon: "business-outline", label: "City", value: city ?? "" },
        { icon: "map-outline", label: "State", value: state ?? "" },
        { icon: "pin-outline", label: "Pincode", value: server?.pincode ?? "" },
        {
          icon: "home-outline",
          label: "Native place",
          value: server?.nativePlace ?? "",
        },
      ],
    },
    {
      title: "Physical details",
      icon: "body-outline",
      screen: "physicalInfo",
      emptyText: "Add your height, weight and blood group.",
      items: [
        { icon: "resize-outline", label: "Height", value: heightText ?? "" },
        { icon: "barbell-outline", label: "Weight", value: weightText },
        {
          icon: "water-outline",
          label: "Blood group",
          value: formatBloodGroup(server?.bloodGroup) ?? "",
        },
        {
          icon: "medkit-outline",
          label: "Health information",
          value: server?.healthInfo ?? "",
        },
      ],
    },
    {
      title: "Religion & community",
      icon: "sparkles-outline",
      screen: "ReligionInfo",
      emptyText: "Add your religion, caste and zodiac sign.",
      items: [
        {
          icon: "sparkles-outline",
          label: "Religion",
          value: server?.religion ?? "",
        },
        { icon: "people-outline", label: "Caste", value: server?.caste ?? "" },
        {
          icon: "people-circle-outline",
          label: "Sub caste",
          value: server?.subCaste ?? "",
        },
        {
          icon: "flower-outline",
          label: "Gothra",
          value: server?.gothra ?? "",
        },
        {
          icon: "star-outline",
          label: "Zodiac",
          value: server?.zodiac ?? server?.starSign ?? "",
        },
        {
          icon: "language-outline",
          label: "Mother tongue",
          value: server?.motherTongue ?? "",
        },
      ],
    },
    {
      title: "Education & career",
      icon: "school-outline",
      screen: "careerLocationInfo",
      emptyText: "Add what you studied and what you do.",
      items: [
        {
          icon: "school-outline",
          label: "Highest education",
          value: education ?? "",
        },
        {
          icon: "library-outline",
          label: "College",
          value: server?.college ?? "",
        },
        {
          icon: "business-outline",
          label: "Employed in",
          value: formatEmployedIn(server?.employedIn) ?? "",
        },
        {
          icon: "briefcase-outline",
          label: "Occupation",
          value: occupation ?? "",
        },
        {
          icon: "business-outline",
          label: "Organization",
          value: server?.organization ?? "",
        },
        {
          icon: "cash-outline",
          label: "Annual income",
          value: server?.annualIncome != null ? String(server.annualIncome) : "",
        },
      ],
    },
    {
      title: "Family",
      icon: "home-outline",
      screen: "FamilyInfo",
      emptyText: "Add your family type, parents and siblings.",
      items: [
        {
          icon: "home-outline",
          label: "Family type",
          value: humanize(server?.familyType) ?? "",
        },
        {
          icon: "ribbon-outline",
          label: "Family status",
          value: humanize(server?.familyStatus) ?? "",
        },
        {
          icon: "person-outline",
          label: "Father's name",
          value: server?.fatherName ?? "",
        },
        {
          icon: "briefcase-outline",
          label: "Mother's occupation",
          value: server?.motherOccupation ?? "",
        },
        { icon: "people-outline", label: "Siblings", value: siblingsText },
        {
          icon: "document-text-outline",
          label: "About family",
          value: aboutFamilyText,
          wide: true,
        },
      ],
    },
  ];

  const lifestyleItems: ProfileLifestyleItem[] = [
    server?.diet
      ? { icon: "restaurant-outline" as IconName, label: `${server.diet} diet` }
      : null,
    server?.smoke
      ? {
          icon: "ban-outline" as IconName,
          label: /^(never|no|none|non)/i.test(server.smoke)
            ? "Non-smoker"
            : `${server.smoke.replace(/ly$/i, "")} smoker`,
        }
      : null,
    server?.drink
      ? {
          icon: "wine-outline" as IconName,
          label: /^(never|no|none|non)/i.test(server.drink)
            ? "Non-drinker"
            : `${server.drink.replace(/ly$/i, "")} drinker`,
        }
      : null,
    server?.pets
      ? { icon: "paw-outline" as IconName, label: server.pets }
      : null,
  ].filter((item): item is ProfileLifestyleItem => Boolean(item));

  const assessed =
    Boolean(meter?.assessmentCompleted) && typeof meter?.score === "number";

  // ── Handlers ────────────────────────────────────────────────────────────────
  const onRefresh = useCallback(async () => {
    await Promise.all([serverQuery.refetch(), statsQuery.refetch(), meterQuery.refetch()]);
  }, [serverQuery, statsQuery, meterQuery]);

  // Spinner only for an explicit pull-to-refresh — tab switches and focus
  // refetches update silently from cache, like WhatsApp/Instagram.
  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  }, [onRefresh]);

  const openEditor = useCallback(
    (step?: "photos" | "lifestyle" | "basic") => {
      selectionHaptic();
      router.push(
        step ? `../../edit-profile/${step}?source=profile` : "/edit-profile",
      );
    },
    [router],
  );

  const openSection = useCallback(
    (section: ProfileSectionId) => {
      selectionHaptic();
      router.push(`/edit-profile/${section}`);
    },
    [router],
  );

  const openUpdateScreen = useCallback(
    (screen: UpdateScreen) => {
      selectionHaptic();
      router.push(`/screen/update-profile/${screen}` as never);
    },
    [router],
  );

  const handleShare = useCallback(() => {
    void Share.share({
      message: `I'm on Restart Matrimony — take a look at my profile: ${name}`,
    }).catch(() => undefined);
  }, [name]);

  const isInitialLoading = serverQuery.isPending && !server;

  const heroHeight = Math.min(windowHeight * 0.36, 320);
  const coverGradient: [string, string] = DEFAULT_COVER;

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const scrolledPast =
        event.nativeEvent.contentOffset.y > heroHeight - insets.top - 32;
      setHeroScrolledPast(scrolledPast);
    },
    [heroHeight, insets.top],
  );

  if (isInitialLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <StatusBar style="light" />
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentInsetAdjustmentBehavior="never"
          contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        >
          <Skeleton
            width="100%"
            height={Math.min(windowHeight * 0.36, 320)}
            radius={0}
          />
          <View style={{ marginTop: -ms(30), paddingHorizontal: spacing.lg }}>
            <View
              style={{
                backgroundColor: colors.card,
                borderRadius: radii.xl,
                padding: spacing.lg,
                gap: spacing.md,
                borderWidth: 1,
                borderColor: colors.cardBorder,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                }}
              >
                <Skeleton width="28%" height={14} />
                <Skeleton width="28%" height={14} />
                <Skeleton width="28%" height={14} />
              </View>
            </View>
          </View>

          <View
            style={{
              paddingHorizontal: spacing.lg,
              marginTop: spacing.xl,
              gap: spacing.lg,
            }}
          >
            <View style={{ gap: spacing.xs }}>
              <Skeleton width="42%" height={28} />
              <Skeleton width="58%" height={14} />
            </View>

            <View
              style={{
                backgroundColor: colors.card,
                borderRadius: radii.xl,
                padding: spacing.lg,
                gap: spacing.md,
                borderWidth: 1,
                borderColor: colors.cardBorder,
              }}
            >
              <Skeleton width="36%" height={18} />
              <Skeleton width="100%" height={14} />
              <Skeleton width="92%" height={14} />
              <Skeleton width="74%" height={14} />
            </View>

            <View
              style={{
                backgroundColor: colors.card,
                borderRadius: radii.xl,
                padding: spacing.lg,
                gap: spacing.md,
                borderWidth: 1,
                borderColor: colors.cardBorder,
              }}
            >
              <Skeleton width="40%" height={18} />
              <View style={{ flexDirection: "row", gap: spacing.md }}>
                <Skeleton width={72} height={72} radius={16} />
                <Skeleton width={72} height={72} radius={16} />
                <Skeleton width={72} height={72} radius={16} />
              </View>
            </View>

            <View
              style={{
                backgroundColor: colors.card,
                borderRadius: radii.xl,
                padding: spacing.lg,
                gap: spacing.md,
                borderWidth: 1,
                borderColor: colors.cardBorder,
              }}
            >
              <Skeleton width="34%" height={18} />
              <Skeleton width="100%" height={14} />
              <Skeleton width="86%" height={14} />
              <Skeleton width="70%" height={14} />
            </View>
          </View>
        </ScrollView>

        <ProfileTopBar
          scrolled={false}
          onMenu={openSideNav}
          onShare={handleShare}
          onEditPhoto={() => openEditor("photos")}
        />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style={heroScrolledPast && !isDark ? "dark" : "light"} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        overScrollMode="never"
        scrollEventThrottle={16}
        onScroll={handleScroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void handleRefresh()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        contentContainerStyle={{
          paddingBottom: insets.bottom + spacing.xxxl + spacing.lg,
        }}
      >
        <ProfileHero
          name={name}
          age={age}
          gender={gender}
          phone={phone}
          email={email}
          completion={completion}
          kycVerified={kycVerified}
          photos={photos}
          coverGradient={coverGradient}
          onEditPhoto={() => openEditor("photos")}
          onEditBasicInfo={() => openUpdateScreen("basicInfo")}
        />

        {/* Stat strip overlaps the cover */}
        {/* <View
          style={{
            marginTop: -ms(30),
            paddingHorizontal: spacing.lg,
            zIndex: 2,
          }}
        >
          <ProfileStatsBar
            loading={statsQuery.isLoading}
            items={[
              {
                icon: "eye-outline",
                label: "Profile views",
                value: stats?.profileViews ?? 0,
                color: "#0EA5E9",
              },
              {
                icon: "heart-outline",
                label: "Matches",
                value: stats?.totalMatches ?? 0,
                color: colors.primary,
              },
              {
                icon: "chatbubble-ellipses-outline",
                label: "Chats",
                value: stats?.totalChats ?? 0,
                color: colors.success,
              },
            ]}
          />
        </View> */}

        <View
          style={{
            paddingHorizontal: spacing.lg,
            marginTop: spacing.lg,
            gap: spacing.lg,
          }}
        >
          {/* <View style={{ gap: spacing.xxs, paddingHorizontal: spacing.xs }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: spacing.sm,
              }}
            >
              <View style={{ flex: 1, gap: spacing.xxs }}>
                <AppText variant="h2">Your profile</AppText>
                <AppText variant="caption" color="textMuted">
                  Your story, details and photos.
                </AppText>
              </View>
              <Pressable
                onPress={() => openEditor()}
                accessibilityRole="button"
                accessibilityLabel="Edit profile"
                style={({ pressed }) => ({
                  flexDirection: "row",
                  alignItems: "center",
                  gap: spacing.xs,
                  paddingHorizontal: spacing.md,
                  paddingVertical: spacing.sm,
                  borderRadius: radii.pill,
                  backgroundColor: colors.primarySoft,
                  borderWidth: 1,
                  borderColor: colors.primary + "22",
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                <Ionicons name="create-outline" size={ms(14)} color={colors.primary} />
                <AppText
                  style={{
                    fontFamily: "Poppins_600SemiBold",
                    fontSize: ms(12),
                    color: colors.primary,
                  }}
                >
                  Edit
                </AppText>
              </Pressable>
            </View>
          </View> */}

          {serverQuery.isError && !server && (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.sm,
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.sm,
                borderRadius: radii.lg,
                borderWidth: 1,
                borderColor: colors.danger + "33",
                backgroundColor: colors.danger + "10",
              }}
            >
              <Ionicons
                name="cloud-offline-outline"
                size={ms(16)}
                color={colors.danger}
              />
              <AppText
                style={{
                  flex: 1,
                  fontFamily: "Poppins_400Regular",
                  fontSize: ms(11.5),
                  lineHeight: ms(16),
                  color: colors.textMuted,
                }}
              >
                Couldn&apos;t load your profile. Pull down to try again.
              </AppText>
            </View>
          )}

          {shouldShowCompletionCard && (
            <Reveal index={0}>
              <ProfileCompletionCard
                strength={strength}
                onOpenSection={openSection}
                onViewAll={() => openEditor()}
              />
            </Reveal>
          )}

          {!!about && (
            <Reveal index={1}>
              <ProfileBioCard
                about={about}
                onEdit={() => openUpdateScreen("aboutMeinfo")}
              />
            </Reveal>
          )}

          {detailSections.map((section) => (
            <Reveal key={section.title} index={2}>
              <ProfileDetailsCard
                title={section.title}
                icon={section.icon}
                emptyText={section.emptyText}
                items={section.items.filter((item) => Boolean(item.value))}
                onEdit={() => openUpdateScreen(section.screen)}
              />
            </Reveal>
          ))}

          <Reveal index={3}>
            <ProfileLifestyleCard
              items={lifestyleItems}
              onEdit={() => openUpdateScreen("lifeStyleInfo")}
            />
          </Reveal>

          {interests.length > 0 && (
            <Reveal index={4}>
              <ProfileInterestsCard
                items={interests}
                onEdit={() => openUpdateScreen("intrestInfo")}
              />
            </Reveal>
          )}

          <Reveal index={5}>
            <ProfilePhotosCard
              photos={photos}
              onAdd={() => openUpdateScreen("gellery")}
            />
          </Reveal>

          {/* <Reveal index={6}>
            <ProfileRestartMeter
              score={meter?.score}
              level={meter?.level}
              assessed={assessed}
              onPress={() => router.push("/screen/restart-meter")}
            />
          </Reveal> */}
        </View>
      </ScrollView>

      <ProfileTopBar
        scrolled={heroScrolledPast}
        onMenu={openSideNav}
        onShare={handleShare}
        // onEditPhoto={() => openEditor("photos")}
      />
    </View>
  );
}
