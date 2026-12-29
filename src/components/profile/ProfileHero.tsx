import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState } from "react";
import {
  StyleSheet,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/AppText";
import { AppIcon, type AppIconName } from "@/components/ui/AppIcon";
import { PressableOpacity } from "@/components/ui/PressableOpacity";
import { useAppTheme } from "@/theme/useAppTheme";
import { getHeroHeight } from "@/utils/profileView";
import { PhotoViewer } from "@/components/ui/PhotoViewer";
import { profileImageSource } from "@/utils/image";

export type ProfileHeroProps = {
  name: string;
  age?: number;
  phone?: string;
  email?: string;
  gender?: string;
  phoneVerified?: boolean;
  emailVerified?: boolean;
  /** One line under the name, e.g. "Chartered Accountant · Mumbai, Maharashtra". */
  headline?: string;
  /** Short chips such as marital status, height and religion. */
  pills?: { icon: AppIconName; label: string }[];
  /** 0–100 profile completion, shown as a pill. */
  completion: number;
  kycVerified: boolean;
  photos: string[];
  /** Fallback gradient when the member has no photos yet. */
  coverGradient: [string, string];
  onEditPhoto: () => void;
  /** Called when the user taps the edit icon on the basic info row. */
  onEditBasicInfo?: () => void;
};

/** Coral light enough to read on a dark photo. */
const ON_PHOTO = "#FF9A9C";

const initialsOf = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "RM";

function HeroPill({ icon, label }: { icon: AppIconName; label: string }) {
  const { ms } = useAppTheme();

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: ms(5),
        backgroundColor: "rgba(255,255,255,0.14)",
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: "rgba(255,255,255,0.28)",
        paddingHorizontal: ms(10),
        paddingVertical: ms(5),
        borderRadius: ms(99),
      }}
    >
      <AppIcon name={icon} size={ms(16)} color="#FFFFFF" accent={ON_PHOTO} />
      <AppText
        style={{
          fontFamily: "Poppins_500Medium",
          fontSize: ms(11),
          // Explicit lineHeight so Poppins is never clipped on iOS
          lineHeight: ms(16),
          color: "rgba(255,255,255,0.94)",
        }}
      >
        {label}
      </AppText>
    </View>
  );
}

function ContactItem({
  icon,
  text,
  verified,
}: {
  icon: AppIconName;
  text: string;
  verified?: boolean;
}) {
  const { ms } = useAppTheme();

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: ms(5),
        flexShrink: 1,
      }}
    >
      <AppIcon name={icon} size={ms(17)} color="#FFFFFF" accent={ON_PHOTO} />
      <AppText
        numberOfLines={1}
        style={{
          fontFamily: "Poppins_400Regular",
          fontSize: ms(12),
          lineHeight: ms(17),
          color: "rgba(255,255,255,0.85)",
          flexShrink: 1,
        }}
      >
        {text}
      </AppText>
      {verified ? (
        <AppIcon name="verified" size={ms(16)} color="#FFFFFF" accent="#12B76A" />
      ) : null}
    </View>
  );
}

/**
 * Full-bleed cover photo with the member's identity overlaid.
 * Tapping the left/right edges steps through photos; the header floats over the image.
 */
export function ProfileHero({
  name,
  age,
  gender,
  phone,
  email,
  phoneVerified,
  emailVerified,
  headline,
  pills = [],
  completion,
  kycVerified,
  photos,
  onEditPhoto,
  onEditBasicInfo,
}: ProfileHeroProps) {
  const { ms, spacing } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const heroHeight = getHeroHeight(height);

  const [activeIdx, setActiveIdx] = useState(0);
  const safeIdx = Math.min(activeIdx, Math.max(photos.length - 1, 0));
  const hasPhotos = photos.length > 0;

  // The first photo is the profile photo. Jump back to it whenever the main
  // photo changes so the new selection is visible right away.
  const mainPhoto = photos[0];
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset carousel when the main photo changes
    setActiveIdx(0);
  }, [mainPhoto]);

  const [viewerOpen, setViewerOpen] = useState(false);

  const goPrev = () => setActiveIdx((i) => Math.max(0, i - 1));
  const goNext = () => setActiveIdx((i) => Math.min(photos.length - 1, i + 1));

  const AVATAR = ms(84);
  const isFemale = gender?.toLowerCase() === "female";
  const hasContact = Boolean(phone || email);

  return (
    <View style={{ width, height: heroHeight, backgroundColor: "#120E1A" }}>
      {/* Cover */}
      <Image
        source={profileImageSource(photos[safeIdx], gender)}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        transition={220}
        cachePolicy="memory-disk"
      />

      <PhotoViewer
        visible={viewerOpen}
        photos={photos}
        initialIndex={safeIdx}
        gender={gender}
        onClose={() => setViewerOpen(false)}
      />

      {/* Empty cover: keep the add-photo CTA over the default image */}
      {/* {!hasPhotos && (
        <View
          pointerEvents="box-none"
          style={{
            position: "absolute",
            top: insets.top + ms(60),
            left: 0,
            right: 0,
            alignItems: "center",
          }}
        >
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={onEditPhoto}
            accessibilityRole="button"
            accessibilityLabel="Add your photo"
            style={{
              width: AVATAR,
              height: AVATAR,
              borderRadius: AVATAR / 2,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "rgba(255,255,255,0.14)",
              borderWidth: 2,
              borderColor: "rgba(255,255,255,0.35)",
            }}
          >
            <AppText
              style={{
                fontFamily: "Poppins_700Bold",
                fontSize: ms(28),
                lineHeight: ms(38),
                color: "#fff",
              }}
            >
              {initialsOf(name)}
            </AppText>
          </TouchableOpacity>
        </View>
      )} */}

      {/* Top gradient — keeps floating controls readable */}
      <LinearGradient
        colors={["rgba(8,5,14,0.65)", "rgba(8,5,14,0)"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: insets.top + ms(100),
        }}
        pointerEvents="none"
      />

      {/* Bottom gradient — anchors name & stats */}
      <LinearGradient
        colors={["rgba(8,5,14,0)", "rgba(8,5,14,0.4)", "rgba(8,5,14,0.95)"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: "65%",
        }}
        pointerEvents="none"
      />

      {/* Centre tap: open the photo full screen */}
      {hasPhotos && (
        <TouchableOpacity
          activeOpacity={1}
          accessibilityRole="imagebutton"
          accessibilityLabel="View photo full screen"
          onPress={() => setViewerOpen(true)}
          style={{
            position: "absolute",
            left: "32%",
            top: 0,
            width: "36%",
            height: "100%",
          }}
        />
      )}

      {/* Photo tap zones */}
      {photos.length > 1 && (
        <>
          <TouchableOpacity
            activeOpacity={1}
            accessibilityRole="button"
            accessibilityLabel="Previous photo"
            onPress={goPrev}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: "32%",
              height: "100%",
            }}
          />
          <TouchableOpacity
            activeOpacity={1}
            accessibilityRole="button"
            accessibilityLabel="Next photo"
            onPress={goNext}
            style={{
              position: "absolute",
              right: 0,
              top: 0,
              width: "32%",
              height: "100%",
            }}
          />
        </>
      )}

      {/* Identity block */}
      <View
        pointerEvents="box-none"
        style={{
          position: "absolute",
          left: spacing.lg,
          right: spacing.lg,
          bottom: spacing.lg,
          gap: ms(6),
        }}
      >
        {/* Photo position indicator */}
        {/* {photos.length > 1 ? (
          <View
            pointerEvents="none"
            accessibilityLabel={`Photo ${safeIdx + 1} of ${photos.length}`}
            style={{ flexDirection: "row", gap: ms(5), marginBottom: ms(4) }}
          >
            {photos.map((_, i) => (
              <View
                key={i}
                style={{
                  width: i === safeIdx ? ms(20) : ms(6),
                  height: ms(5),
                  borderRadius: ms(3),
                  backgroundColor:
                    i === safeIdx ? "#fff" : "rgba(255,255,255,0.4)",
                }}
              />
            ))}
          </View>
        ) : null} */}

        {/* Name row: gender icon • name, age • edit icon • verified badge */}
        <View
          style={{ flexDirection: "row", alignItems: "center", gap: ms(8) }}
        >
          {gender ? (
            <View
              style={{
                width: ms(28),
                height: ms(28),
                borderRadius: ms(14),
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: isFemale
                  ? "rgba(236,72,153,0.28)"
                  : "rgba(59,130,246,0.28)",
                borderWidth: 1,
                borderColor: isFemale
                  ? "rgba(236,72,153,0.5)"
                  : "rgba(59,130,246,0.5)",
              }}
            >
              <AppIcon
                name={isFemale ? "female" : "male"}
                size={ms(18)}
                color="#FFFFFF"
                accent={isFemale ? "#F9A8D4" : "#93C5FD"}
              />
            </View>
          ) : null}

          <AppText
            numberOfLines={1}
            accessibilityRole="header"
            style={{
              flex: 1,
              fontFamily: "Poppins_700Bold",
              fontSize: ms(24),
              lineHeight: ms(34),
              color: "#fff",
              letterSpacing: -0.3,
            }}
          >
            {name}
            {age ? `, ${age}` : ""}
          </AppText>

          <PressableOpacity
            onPress={onEditBasicInfo}
            accessibilityRole="button"
            accessibilityLabel="Edit basic info"
            hitSlop={12}
          >
            <View
              style={{
                width: ms(32),
                height: ms(32),
                borderRadius: ms(16),
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "rgba(255,255,255,0.18)",
                borderWidth: 1,
                borderColor: "rgba(255,255,255,0.3)",
              }}
            >
              <AppIcon name="edit" size={ms(18)} color="#FFFFFF" accent={ON_PHOTO} />
            </View>
          </PressableOpacity>

          {kycVerified && (
            <View
              accessibilityLabel="Verified profile"
              style={{
                width: ms(22),
                height: ms(22),
                borderRadius: ms(11),
                backgroundColor: "#3B82F6",
                alignItems: "center",
                justifyContent: "center",
                borderWidth: 1.5,
                borderColor: "rgba(255,255,255,0.7)",
              }}
            >
              <AppIcon name="check" size={ms(15)} color="#FFFFFF" />
            </View>
          )}
        </View>

        {/* Headline: occupation · location */}
        {headline ? (
          <AppText
            numberOfLines={2}
            style={{
              fontFamily: "Poppins_500Medium",
              fontSize: ms(13),
              lineHeight: ms(19),
              color: "rgba(255,255,255,0.92)",
            }}
          >
            {headline}
          </AppText>
        ) : null}

        {/* Phone & email */}
        {hasContact ? (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              flexWrap: "wrap",
              columnGap: ms(14),
              rowGap: ms(2),
              marginTop: ms(2),
            }}
          >
            {phone ? (
              <ContactItem
                icon="phone"
                text={phone}
                verified={phoneVerified}
              />
            ) : null}
            {email ? (
              <ContactItem
                icon="mail"
                text={email}
                verified={emailVerified}
              />
            ) : null}
          </View>
        ) : null}

        {/* Pills */}
        {pills.length > 0 || completion > 0 ? (
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              gap: ms(7),
              marginTop: ms(2),
            }}
          >
            {pills.map((pill) => (
              <HeroPill key={pill.label} icon={pill.icon} label={pill.label} />
            ))}
            {completion > 0 ? (
              <HeroPill
                icon="award"
                label={`${completion}% complete`}
              />
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}
