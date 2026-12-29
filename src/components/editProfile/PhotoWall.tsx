import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { AppIcon, type AppIconName } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { PhotoViewer } from "@/components/ui/PhotoViewer";
import { PressableOpacity } from "@/components/ui/PressableOpacity";
import { useAppTheme } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";
import { getLocalImageSizeLabel, IMAGE_RULES_HINT } from "@/utils/imageValidation";

export type PhotoIdea = { icon: AppIconName; label: string };

type PhotoWallProps = {
  /** Leave out when the screen already has a heading. */
  title?: string;
  hint: string;
  photos: string[];
  /** All places on the wall, filled and empty. */
  total: number;
  /** What to add in each empty place, in order. */
  ideas: readonly PhotoIdea[];
  busy: boolean;
  onAdd: () => void;
  onTakePhoto: () => void;
  onRemove: (uri: string) => void;
  /** When set, the first photo is the main one and the others can replace it. */
  onMakeMain?: (uri: string) => void;
};

/** One large and two small tiles on top; the rest in rows below. */
const TOP_TILES = 3;
const ROW_TILES = 3;
/** Heights relative to the wall width. */
const TOP_RATIO = 0.92;
const ROW_RATIO = 0.48;
const FULL_ROW_RATIO = 0.4;

const isUnsaved = (uri: string) => !/^https?:\/\//i.test(uri);

/** Photo editor where every place is visible, filled or with an idea to add. */
export function PhotoWall({
  title,
  hint,
  photos,
  total,
  ideas,
  busy,
  onAdd,
  onTakePhoto,
  onRemove,
  onMakeMain,
}: PhotoWallProps) {
  const { colors, spacing, radii, ms } = useAppTheme();
  const [width, setWidth] = useState(0);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  // Read from disk only when the photos change, not on every render.
  const sizeLabels = useMemo(
    () => new Map(photos.map((uri) => [uri, getLocalImageSizeLabel(uri)])),
    [photos],
  );

  const gap = spacing.sm;
  /** Coral wash that works on the light and dark backgrounds. */
  const tint = `${colors.primary}1A`;
  const canAdd = photos.length < total;

  const rows: number[][] = [];
  for (let start = TOP_TILES; start < total; start += ROW_TILES) {
    const end = Math.min(start + ROW_TILES, total);
    rows.push(Array.from({ length: end - start }, (_, i) => start + i));
  }

  const round = {
    position: "absolute",
    width: ms(28),
    height: ms(28),
    borderRadius: ms(14),
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(12,8,20,0.6)",
  } as const;
  const label = {
    position: "absolute",
    bottom: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radii.pill,
  } as const;

  const renderPhoto = (uri: string, index: number) => {
    const isMain = Boolean(onMakeMain) && index === 0;
    return (
      <>
        <PressableOpacity
          onPress={() => {
            selectionHaptic();
            setOpenIndex(index);
          }}
          pressedOpacity={0.85}
          accessibilityRole="imagebutton"
          accessibilityLabel={`${isMain ? "Main photo" : `Photo ${index + 1} of ${photos.length}`}. Open full screen.`}
          style={StyleSheet.absoluteFill}
        >
          <Image
            source={{ uri }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={200}
          />
        </PressableOpacity>
        {isMain ? (
          <View
            pointerEvents="none"
            style={[label, { left: spacing.sm, backgroundColor: colors.primary }]}
          >
            <AppText variant="captionMedium" color="textInverse">
              Main photo
            </AppText>
          </View>
        ) : onMakeMain ? (
          <PressableOpacity
            onPress={() => {
              onMakeMain(uri);
            }}
            disabled={busy}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`Make photo ${index + 1} your main photo`}
            style={[round, { left: spacing.sm, bottom: spacing.sm }]}
          >
            <Ionicons name="star-outline" size={ms(15)} color="#fff" />
          </PressableOpacity>
        ) : null}
        {isUnsaved(uri) ? (
          <View
            pointerEvents="none"
            style={[
              label,
              { right: spacing.sm, backgroundColor: "rgba(12,8,20,0.6)" },
            ]}
          >
            <AppText variant="captionMedium" color="textInverse">
              {sizeLabels.get(uri) ?? "New"}
            </AppText>
          </View>
        ) : null}
        <PressableOpacity
          onPress={() => {
            selectionHaptic();
            onRemove(uri);
          }}
          disabled={busy}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Remove photo ${index + 1}`}
          style={[round, { top: spacing.sm, right: spacing.sm }]}
        >
          <Ionicons name="close" size={ms(17)} color="#fff" />
        </PressableOpacity>
      </>
    );
  };

  const renderIdea = (index: number) => {
    const idea = ideas[index % ideas.length]!;
    const large = index === 0;
    // Only the next place to fill is highlighted.
    const next = index === photos.length;
    const badge = ms(large ? 64 : 40);
    return (
      <PressableOpacity
        onPress={onAdd}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel={`Add a photo. Idea: ${idea.label}`}
        style={[
          StyleSheet.absoluteFill,
          {
            alignItems: "center",
            justifyContent: "center",
            gap: large ? spacing.md : spacing.xs,
            padding: spacing.sm,
          },
        ]}
      >
        <View
          style={{
            width: badge,
            height: badge,
            borderRadius: badge / 2,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: next ? colors.primary : colors.card,
          }}
        >
          {next && busy ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : next ? (
            <Ionicons name="add" size={badge * 0.5} color="#fff" />
          ) : (
            <AppIcon name={idea.icon} size={badge * 0.58} />
          )}
        </View>
        <AppText
          variant={large ? "h3" : "captionMedium"}
          align="center"
          numberOfLines={2}
        >
          {idea.label}
        </AppText>
      </PressableOpacity>
    );
  };

  const renderTile = (index: number, style: StyleProp<ViewStyle>) => {
    if (index >= total) return null;
    const uri = photos[index];
    return (
      <View
        key={uri ?? `idea-${index}`}
        style={[
          {
            overflow: "hidden",
            borderRadius: radii.xl,
            backgroundColor: uri ? colors.skeleton : tint,
          },
          style,
        ]}
      >
        {uri ? renderPhoto(uri, index) : renderIdea(index)}
      </View>
    );
  };

  return (
    <View style={{ gap: spacing.lg }}>
      <View
        style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}
      >
        <View style={{ flex: 1 }}>
          {title ? (
            <AppText variant="h2" accessibilityRole="header">
              {title}
            </AppText>
          ) : null}
          <AppText variant="caption" color="textMuted">
            {hint}
          </AppText>
        </View>
        <View
          accessible
          accessibilityLabel={`${photos.length} of ${total} photos added`}
          style={{
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.xs,
            borderRadius: radii.pill,
            backgroundColor: tint,
          }}
        >
          <AppText variant="bodyMedium" color="primary">
            {photos.length}/{total}
          </AppText>
        </View>
      </View>

      <View
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        style={{ gap }}
      >
        {width > 0 ? (
          <>
            <View
              style={{ flexDirection: "row", gap, height: width * TOP_RATIO }}
            >
              {renderTile(0, { flex: 2 })}
              {total > 1 ? (
                <View style={{ flex: 1, gap }}>
                  {renderTile(1, { flex: 1 })}
                  {renderTile(2, { flex: 1 })}
                </View>
              ) : null}
            </View>
            {rows.map((row) => (
              <View
                key={row[0]}
                style={{
                  flexDirection: "row",
                  gap,
                  height:
                    width *
                    (row.length === ROW_TILES ? FULL_ROW_RATIO : ROW_RATIO),
                }}
              >
                {row.map((index) => renderTile(index, { flex: 1 }))}
              </View>
            ))}
          </>
        ) : null}
      </View>

      <View style={{ alignItems: "center", gap: spacing.sm }}>
        {canAdd && Platform.OS !== "web" ? (
          <PressableOpacity
            onPress={onTakePhoto}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel="Take a photo with the camera"
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: spacing.sm,
              minHeight: ms(44),
              paddingHorizontal: spacing.lg,
            }}
          >
            <Ionicons name="camera" size={ms(20)} color={colors.primary} />
            <AppText variant="bodyMedium" color="primary">
              Take a photo instead
            </AppText>
          </PressableOpacity>
        ) : null}
        <AppText variant="caption" color="textMuted" align="center">
          {IMAGE_RULES_HINT}
        </AppText>
      </View>

      <PhotoViewer
        visible={openIndex !== null}
        photos={photos}
        initialIndex={openIndex ?? 0}
        onClose={() => setOpenIndex(null)}
      />
    </View>
  );
}
