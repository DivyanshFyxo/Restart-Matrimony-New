import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { memo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { PhotoViewer } from "@/components/ui/PhotoViewer";
import { PressableOpacity } from "@/components/ui/PressableOpacity";
import { useAppTheme, useThemedStyles } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";
import { MAX_PHOTOS } from "@/utils/profile";

import { EditLink } from "./ProfileDetailCards";

const COLUMNS = 3;

type ProfilePhotosCardProps = {
  /** Profile photo first. */
  photos: string[];
  /** Opens the screen where photos are added, removed and reordered. */
  onAdd: () => void;
};

/** Photo collage. Tapping a photo opens it full screen. */
export const ProfilePhotosCard = memo(function ProfilePhotosCard({
  photos,
  onAdd,
}: ProfilePhotosCardProps) {
  const t = useAppTheme();
  const [gridWidth, setGridWidth] = useState(0);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [failed, setFailed] = useState<string[]>([]);

  const gap = t.spacing.sm;
  const tile = Math.max(
    0,
    Math.floor((gridWidth - gap * (COLUMNS - 1)) / COLUMNS),
  );

  const styles = useThemedStyles((th) => ({
    card: {
      backgroundColor: th.colors.card,
      borderRadius: th.radii.lg,
      borderWidth: 1,
      borderColor: th.colors.cardBorder,
      padding: th.spacing.md,
      gap: th.spacing.md,
    },
    header: { flexDirection: "row", alignItems: "center", gap: th.ms(8) },
    iconBox: {
      width: th.ms(30),
      height: th.ms(30),
      borderRadius: th.ms(10),
      backgroundColor: th.colors.primary + "18",
      alignItems: "center",
      justifyContent: "center",
    },
    title: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: th.ms(14.5),
      color: th.colors.text,
    },
    hint: {
      fontFamily: "Poppins_400Regular",
      fontSize: th.fs(11.5),
      color: th.colors.textMuted,
    },
    tile: {
      borderRadius: th.radii.lg,
      overflow: "hidden",
      backgroundColor: th.colors.skeleton,
    },
    center: { alignItems: "center", justifyContent: "center" },
    badge: {
      position: "absolute",
      left: th.spacing.sm,
      bottom: th.spacing.sm,
      flexDirection: "row",
      alignItems: "center",
      gap: th.spacing.xxs,
      paddingHorizontal: th.spacing.sm,
      paddingVertical: th.ms(4),
      borderRadius: th.radii.pill,
      backgroundColor: "rgba(12,8,20,0.64)",
    },
    badgeText: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: th.fs(10.5),
      color: "#fff",
    },
    add: {
      borderRadius: th.radii.lg,
      borderWidth: 1.5,
      borderStyle: "dashed",
      borderColor: th.colors.primary + "66",
      backgroundColor: th.colors.primarySoft,
      alignItems: "center",
      justifyContent: "center",
      gap: 2,
    },
    addText: {
      fontFamily: "Poppins_500Medium",
      fontSize: th.fs(11),
      color: th.colors.primary,
    },
    empty: {
      minHeight: th.ms(170),
      padding: th.spacing.lg,
      gap: th.spacing.xs,
    },
    emptyText: { textAlign: "center" },
  }));

  const renderPhoto = (index: number, size: number) => {
    const uri = photos[index] ?? "";
    return (
      <PressableOpacity
        key={`${uri}-${index}`}
        onPress={() => {
          selectionHaptic();
          setOpenIndex(index);
        }}
        pressedOpacity={0.85}
        accessibilityRole="imagebutton"
        accessibilityLabel={`Photo ${index + 1} of ${photos.length}. Open full screen.`}
        style={[styles.tile, { width: size, height: size }]}
      >
        {failed.includes(uri) ? (
          <View style={[StyleSheet.absoluteFill, styles.center]}>
            <Ionicons
              name="image-outline"
              size={t.iconSizes.md}
              color={t.colors.textMuted}
            />
          </View>
        ) : (
          <Image
            source={{ uri }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={220}
            cachePolicy="memory-disk"
            onError={() => setFailed((current) => [...current, uri])}
          />
        )}
        {index === 0 ? (
          <View style={styles.badge} pointerEvents="none">
            <Ionicons name="star" size={t.iconSizes.xs - 2} color="#FDE047" />
            <AppText style={styles.badgeText}>Profile photo</AppText>
          </View>
        ) : null}
      </PressableOpacity>
    );
  };

  const renderAdd = (key: string) => (
    <PressableOpacity
      key={key}
      onPress={onAdd}
      pressedOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel="Add a photo"
      style={[styles.add, { width: tile, height: tile }]}
    >
      <Ionicons name="add" size={t.iconSizes.md} color={t.colors.primary} />
      <AppText style={styles.addText}>Add</AppText>
    </PressableOpacity>
  );

  // One large photo with two tiles beside it, then rows of three.
  const canAdd = photos.length < MAX_PHOTOS;
  const beside = [1, 2].map((index) =>
    index < photos.length ? renderPhoto(index, tile) : renderAdd(`add-${index}`),
  );
  const below = photos.slice(3).map((_, i) => renderPhoto(i + 3, tile));
  if (canAdd && photos.length >= 3) below.push(renderAdd("add-below"));

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.iconBox}>
          <Ionicons
            name="images-outline"
            size={t.ms(15)}
            color={t.colors.primary}
          />
        </View>
        <View style={{ flex: 1 }}>
          <AppText accessibilityRole="header" style={styles.title}>
            Photos
          </AppText>
          {photos.length > 0 ? (
            <AppText style={styles.hint}>
              {photos.length} {photos.length === 1 ? "photo" : "photos"} · Tap to
              view
            </AppText>
          ) : null}
        </View>
        <EditLink onPress={onAdd} title="photos" />
      </View>

      {photos.length === 0 ? (
        <PressableOpacity
          onPress={onAdd}
          accessibilityRole="button"
          accessibilityLabel="Add your first photo"
          pressedOpacity={0.8}
          style={[styles.add, styles.empty]}
        >
          <Ionicons
            name="camera-outline"
            size={t.iconSizes.lg}
            color={t.colors.primary}
          />
          <AppText style={styles.title}>Add your first photo</AppText>
          <AppText style={[styles.hint, styles.emptyText]}>
            Clear, friendly photos help people get to know you.
          </AppText>
        </PressableOpacity>
      ) : (
        <View
          style={{ gap }}
          onLayout={(event) => setGridWidth(event.nativeEvent.layout.width)}
        >
          {tile > 0 ? (
            <>
              <View style={{ flexDirection: "row", gap }}>
                {renderPhoto(0, tile * 2 + gap)}
                <View style={{ gap }}>{beside}</View>
              </View>
              {below.length > 0 ? (
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap }}>
                  {below}
                </View>
              ) : null}
            </>
          ) : null}
        </View>
      )}

      <PhotoViewer
        visible={openIndex !== null}
        photos={photos}
        initialIndex={openIndex ?? 0}
        onClose={() => setOpenIndex(null)}
      />
    </View>
  );
});
