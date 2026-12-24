import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter, type Href } from "expo-router";
import { memo, useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  View,
} from "react-native";
import { PressableOpacity } from "@/components/ui/PressableOpacity";

import { AppText } from "@/components/ui/AppText";
import type { IconName } from "@/components/ui/IconButton";
import { useAppTheme, useThemedStyles } from "@/theme/useAppTheme";
import { selectionHaptic } from "@/utils/haptic";

import { ProfileSection } from "./ProfileSection";

/* ────────────────────────────────────────────────────────────────────────────
 * Small shared pieces
 * ──────────────────────────────────────────────────────────────────────────── */

/** "Edit" link shown in a section header. */
export const EditLink = memo(function EditLink({
  onPress,
  title,
}: {
  onPress: () => void;
  title?: string;
}) {
  const { colors, ms } = useAppTheme();
  return (
    <PressableOpacity
      onPress={onPress}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={`Edit ${title ?? ""}`}
      pressedOpacity={0.6}
    >
      <View
        style={{
          width: ms(32),
          height: ms(32),
          borderRadius: ms(16),
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.cardBorder,
        }}
      >
        <Ionicons name="pencil" size={ms(14)} color={colors.primary} />
      </View>
    </PressableOpacity>
  );
});

/** Small muted count shown in a section header, for example "5". */
const CountLabel = memo(function CountLabel({ text }: { text: string }) {
  const t = useAppTheme();
  return (
    <AppText
      numberOfLines={1}
      style={{
        fontFamily: "Poppins_500Medium",
        fontSize: t.fs(11.5),
        color: t.colors.textMuted,
      }}
    >
      {text}
    </AppText>
  );
});

/** Soft call-to-action used inside empty states. */
const SoftButton = memo(function SoftButton({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: IconName;
  onPress: () => void;
}) {
  const t = useAppTheme();
  return (
    <PressableOpacity
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      pressedOpacity={0.7}
      style={{
        alignSelf: "flex-start",
        minHeight: t.minTouchTarget - 6,
        flexDirection: "row",
        alignItems: "center",
        gap: t.spacing.xs + 2,
        paddingHorizontal: t.spacing.lg,
        borderRadius: t.radii.pill,
        backgroundColor: t.colors.primarySoft,
        borderWidth: 1,
        borderColor: t.colors.primary + "33",
      }}
    >
      <Ionicons
        name={icon}
        size={t.iconSizes.xs + 2}
        color={t.colors.primary}
      />
      <AppText
        style={{
          fontFamily: "Poppins_600SemiBold",
          fontSize: t.fs(12.5),
          color: t.colors.primary,
        }}
      >
        {label}
      </AppText>
    </PressableOpacity>
  );
});

/* ────────────────────────────────────────────────────────────────────────────
 * About
 * ──────────────────────────────────────────────────────────────────────────── */

type ProfileBioCardProps = {
  about: string;
  onEdit?: () => void;
};

export const ProfileBioCard = memo(function ProfileBioCard({
  about,
  onEdit,
}: ProfileBioCardProps) {
  const t = useAppTheme();
  const [expanded, setExpanded] = useState(false);
  const text = about.trim();
  const shortLimit = 170;
  const isLong = text.length > shortLimit;

  const styles = useThemedStyles((th) => ({
    quote: {
      borderLeftWidth: 3,
      borderLeftColor: th.colors.primary + "55",
      paddingLeft: th.spacing.md,
    },
    text: {
      fontFamily: "Poppins_400Regular",
      fontSize: th.fs(13.5),
      lineHeight: Math.round(th.fs(13.5) * 1.6),
      color: th.colors.textMuted,
    },
    more: {
      flexDirection: "row",
      alignItems: "center",
      gap: 2,
      alignSelf: "flex-start",
    },
    moreText: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: th.fs(12.5),
      color: th.colors.primary,
    },
    empty: {
      fontFamily: "Poppins_400Regular",
      fontSize: th.fs(12.5),
      lineHeight: Math.round(th.fs(12.5) * 1.5),
      color: th.colors.textMuted,
    },
  }));

  return (
    <ProfileSection
      title="About me"
      icon="person-outline"
      tone={t.colors.primary}
      action={onEdit ? <EditLink onPress={onEdit} /> : undefined}
    >
      {text.length === 0 ? (
        <>
          <AppText style={styles.empty}>
            Tell people a little about yourself. A few honest lines make a big
            difference.
          </AppText>
          {onEdit && (
            <SoftButton
              label="Write something"
              icon="create-outline"
              onPress={onEdit}
            />
          )}
        </>
      ) : (
        <>
          <View style={styles.quote}>
            <AppText style={styles.text} maxFontSizeMultiplier={t.maxFontScale}>
              {isLong && !expanded
                ? `${text.slice(0, shortLimit).trimEnd()}…`
                : text}
            </AppText>
          </View>
          {isLong && (
            <Pressable
              onPress={() => setExpanded((v) => !v)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              accessibilityLabel={expanded ? "Show less" : "Read more"}
              style={styles.more}
            >
              <AppText style={styles.moreText}>
                {expanded ? "Show less" : "Read more"}
              </AppText>
              <Ionicons
                name={expanded ? "chevron-up" : "chevron-down"}
                size={t.iconSizes.xs + 1}
                color={t.colors.primary}
              />
            </Pressable>
          )}
        </>
      )}
    </ProfileSection>
  );
});

/* ────────────────────────────────────────────────────────────────────────────
 * Details
 * ──────────────────────────────────────────────────────────────────────────── */

export type ProfileDetailItem = {
  icon: IconName;
  label: string;
  value: string;
  /** Full-width row for long values such as "About family". */
  wide?: boolean;
};

const DetailCell = memo(function DetailCell({
  item,
  wide = false,
}: {
  item: ProfileDetailItem;
  wide?: boolean;
}) {
  const t = useAppTheme();
  const styles = useThemedStyles((th) => ({
    cell: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: th.spacing.sm + 1,
    },
    cellWide: {
      alignItems: "flex-start",
    },
    iconBox: {
      width: th.ms(32),
      height: th.ms(32),
      borderRadius: th.radii.sm + 1,
      backgroundColor: th.colors.primarySoft,
      alignItems: "center",
      justifyContent: "center",
    },
    texts: { flex: 1 },
    label: {
      fontFamily: "Poppins_400Regular",
      fontSize: th.fs(10.5),
      color: th.colors.textMuted,
    },
    value: {
      fontFamily: "Poppins_500Medium",
      fontSize: th.fs(13),
      lineHeight: Math.round(th.fs(13) * 1.35),
      color: th.colors.text,
    },
  }));

  return (
    <View
      style={[styles.cell, wide && styles.cellWide]}
      accessible
      accessibilityLabel={`${item.label}: ${item.value}`}
    >
      <View style={styles.iconBox}>
        <Ionicons
          name={item.icon}
          size={t.iconSizes.xs + 2}
          color={t.colors.primary}
        />
      </View>
      <View style={styles.texts}>
        <AppText
          style={styles.label}
          numberOfLines={1}
          maxFontSizeMultiplier={t.maxFontScale}
        >
          {item.label}
        </AppText>
        <AppText
          style={styles.value}
          numberOfLines={wide ? undefined : 2}
          maxFontSizeMultiplier={t.maxFontScale}
        >
          {item.value}
        </AppText>
      </View>
    </View>
  );
});

type ProfileDetailsCardProps = {
  title: string;
  icon: IconName;
  /** Shown when nothing in this section is filled in. */
  emptyText: string;
  items: ProfileDetailItem[];
  onEdit?: () => void;
};

/** One small group of profile facts, in a two-column grid. */
export const ProfileDetailsCard = memo(function ProfileDetailsCard({
  title,
  icon,
  emptyText,
  items,
  onEdit,
}: ProfileDetailsCardProps) {
  const { colors } = useAppTheme();
  // Wide items get their own row; everything else fills a two-column grid.
  const rows: ProfileDetailItem[][] = [];
  for (const item of items) {
    const lastRow = rows[rows.length - 1];
    const canFillLastRow =
      !item.wide && lastRow && lastRow.length === 1 && !lastRow[0]?.wide;
    if (canFillLastRow) lastRow.push(item);
    else rows.push([item]);
  }

  const styles = useThemedStyles((th) => ({
    grid: { gap: th.spacing.md },
    row: { flexDirection: "row", gap: th.spacing.lg },
    rowDivider: {
      paddingTop: th.spacing.md,
      borderTopWidth: th.hairline,
      borderTopColor: th.colors.cardBorder,
    },
    empty: {
      fontFamily: "Poppins_400Regular",
      fontSize: th.fs(12.5),
      color: th.colors.textMuted,
    },
  }));

  return (
    <ProfileSection
      title={title}
      icon={icon}
      tone={colors.primary}
      action={onEdit ? <EditLink onPress={onEdit} title={title} /> : undefined}
    >
      {items.length === 0 ? (
        <AppText style={styles.empty}>{emptyText}</AppText>
      ) : (
        <View style={styles.grid}>
          {rows.map((row, index) => (
            <View
              key={row.map((item) => item.label).join("|")}
              style={[styles.row, index > 0 && styles.rowDivider]}
            >
              {row.map((item) => (
                <DetailCell key={item.label} item={item} wide={item.wide} />
              ))}
              {row.length === 1 && !row[0]?.wide && (
                <View style={{ flex: 1 }} />
              )}
            </View>
          ))}
        </View>
      )}
    </ProfileSection>
  );
});

/* ────────────────────────────────────────────────────────────────────────────
 * Lifestyle
 * ──────────────────────────────────────────────────────────────────────────── */

export type ProfileLifestyleItem = {
  icon: IconName;
  label: string;
};

export const ProfileLifestyleCard = memo(function ProfileLifestyleCard({
  items,
  onEdit,
}: {
  items: ProfileLifestyleItem[];
  onEdit?: () => void;
}) {
  const t = useAppTheme();
  const tone = t.colors.accent;
  const styles = useThemedStyles((th) => ({
    wrap: { flexDirection: "row", flexWrap: "wrap", gap: th.spacing.sm },
    pill: {
      flexDirection: "row",
      alignItems: "center",
      gap: th.spacing.sm - 1,
      backgroundColor: th.colors.surface,
      borderWidth: th.hairline,
      borderColor: th.colors.cardBorder,
      paddingVertical: th.spacing.xs + 1,
      paddingLeft: th.spacing.xs + 2,
      paddingRight: th.spacing.md,
      borderRadius: th.radii.pill,
    },
    dot: {
      width: th.ms(24),
      height: th.ms(24),
      borderRadius: th.ms(12),
      backgroundColor: th.colors.accentSoft,
      alignItems: "center",
      justifyContent: "center",
    },
    text: {
      fontFamily: "Poppins_500Medium",
      fontSize: th.fs(12.5),
      color: th.colors.text,
    },
    empty: {
      fontFamily: "Poppins_400Regular",
      fontSize: th.fs(12.5),
      color: th.colors.textMuted,
    },
  }));

  return (
    <ProfileSection
      title="Lifestyle"
      icon="leaf-outline"
      tone={tone}
      action={onEdit ? <EditLink onPress={onEdit} /> : undefined}
    >
      {items.length === 0 ? (
        <AppText style={styles.empty}>
          Add your diet and habits so matches know your lifestyle.
        </AppText>
      ) : (
        <View style={styles.wrap}>
          {items.map((item, index) => (
            <View key={`${item.label}-${index}`} style={styles.pill}>
              <View style={styles.dot}>
                <Ionicons name={item.icon} size={t.iconSizes.xs} color={tone} />
              </View>
              <AppText
                style={styles.text}
                maxFontSizeMultiplier={t.maxFontScale}
              >
                {item.label}
              </AppText>
            </View>
          ))}
        </View>
      )}
    </ProfileSection>
  );
});

/* ────────────────────────────────────────────────────────────────────────────
 * Interests
 * ──────────────────────────────────────────────────────────────────────────── */

export type ProfileInterestItem = {
  icon: IconName;
  label: string;
};

export type ProfileInterestsCardProps = {
  items: ProfileInterestItem[];
  onEdit?: () => void;
};

export const ProfileInterestsCard = memo(function ProfileInterestsCard({
  items,
  onEdit,
}: ProfileInterestsCardProps) {
  const t = useAppTheme();
  const styles = useThemedStyles((th) => ({
    wrap: { flexDirection: "row", flexWrap: "wrap", gap: th.spacing.sm },
    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: th.spacing.xs + 2,
      borderWidth: 1,
      paddingHorizontal: th.spacing.md,
      paddingVertical: th.spacing.xs + 3,
      borderRadius: th.radii.pill,
    },
    text: { fontFamily: "Poppins_500Medium", fontSize: th.fs(12.5) },
  }));

  return (
    <ProfileSection
      title="Interests"
      icon="heart-outline"
      tone={t.colors.accent}
      action={
        onEdit ? (
          <EditLink onPress={onEdit} />
        ) : (
          <CountLabel text={String(items.length)} />
        )
      }
    >
      <View style={styles.wrap}>
        {items.map((item, index) => {
          const color = index % 2 === 0 ? t.colors.primary : t.colors.accent;
          return (
            <View
              key={`${item.label}-${index}`}
              style={[
                styles.chip,
                { backgroundColor: color + "12", borderColor: color + "33" },
              ]}
            >
              <Ionicons
                name={item.icon}
                size={t.iconSizes.xs + 1}
                color={color}
              />
              <AppText
                style={[styles.text, { color }]}
                maxFontSizeMultiplier={t.maxFontScale}
              >
                {item.label}
              </AppText>
            </View>
          );
        })}
      </View>
    </ProfileSection>
  );
});

/* ────────────────────────────────────────────────────────────────────────────
 * Account
 * ──────────────────────────────────────────────────────────────────────────── */

type AccountRowDef = {
  key: string;
  icon: IconName;
  label: string;
  description: string;
  href: Href;
  tone: string;
};

const ACCOUNT_ROWS: AccountRowDef[] = [
  {
    key: "edit",
    icon: "create-outline",
    label: "Edit profile",
    description: "Photos, details and preferences",
    href: "/edit-profile",
    tone: "#FD595C",
  },
  {
    key: "preferences",
    icon: "options-outline",
    label: "Partner preferences",
    description: "Who you want to meet",
    href: "/settings/preferences",
    tone: "#8944FF",
  },
  {
    key: "kyc",
    icon: "shield-checkmark-outline",
    label: "Verification & KYC",
    description: "Build trust with a verified badge",
    href: "/settings/kyc",
    tone: "#22C55E",
  },
  {
    key: "settings",
    icon: "settings-outline",
    label: "Settings",
    description: "Account, privacy and notifications",
    href: "/settings",
    tone: "#6B7280",
  },
  {
    key: "help",
    icon: "help-circle-outline",
    label: "Help & support",
    description: "FAQs and contact us",
    href: "/settings/help",
    tone: "#0EA5E9",
  },
];

const AccountRow = memo(function AccountRow({
  row,
  first,
  verified,
  onPress,
}: {
  row: AccountRowDef;
  first: boolean;
  /** Only used by the KYC row. */
  verified?: boolean;
  onPress: (href: Href) => void;
}) {
  const [rowPressed, setRowPressed] = useState(false);
  const t = useAppTheme();
  const styles = useThemedStyles((th) => ({
    row: {
      minHeight: th.minTouchTarget + 8,
      flexDirection: "row",
      alignItems: "center",
      gap: th.spacing.md,
      paddingHorizontal: th.spacing.md,
      paddingVertical: th.spacing.sm + 2,
    },
    divider: {
      borderTopWidth: th.hairline,
      borderTopColor: th.colors.cardBorder,
    },
    iconBox: {
      width: th.ms(34),
      height: th.ms(34),
      borderRadius: th.radii.md - 1,
      alignItems: "center",
      justifyContent: "center",
    },
    texts: { flex: 1 },
    label: {
      fontFamily: "Poppins_500Medium",
      fontSize: th.fs(13.5),
      color: th.colors.text,
    },
    description: {
      fontFamily: "Poppins_400Regular",
      fontSize: th.fs(11),
      color: th.colors.textMuted,
    },
    status: {
      flexDirection: "row",
      alignItems: "center",
      gap: 3,
      borderRadius: th.radii.pill,
      paddingHorizontal: th.spacing.sm,
      paddingVertical: 2,
    },
    statusText: { fontFamily: "Poppins_600SemiBold", fontSize: th.fs(10) },
  }));

  const showStatus = row.key === "kyc" && verified !== undefined;
  const statusColor = verified ? "#22C55E" : "#F59E0B";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={row.label}
      onPress={() => onPress(row.href)}
      onPressIn={() => setRowPressed(true)}
      onPressOut={() => setRowPressed(false)}
      style={[
        styles.row,
        !first && styles.divider,
        { backgroundColor: rowPressed ? t.colors.surface : t.colors.card },
      ]}
    >
      <View style={[styles.iconBox, { backgroundColor: row.tone + "14" }]}>
        <Ionicons name={row.icon} size={t.iconSizes.xs + 3} color={row.tone} />
      </View>
      <View style={styles.texts}>
        <AppText style={styles.label} maxFontSizeMultiplier={t.maxFontScale}>
          {row.label}
        </AppText>
        <AppText
          style={styles.description}
          numberOfLines={1}
          maxFontSizeMultiplier={t.maxFontScale}
        >
          {row.description}
        </AppText>
      </View>
      {showStatus && (
        <View style={[styles.status, { backgroundColor: statusColor + "1F" }]}>
          <Ionicons
            name={verified ? "checkmark-circle" : "time-outline"}
            size={t.iconSizes.xs - 1}
            color={statusColor}
          />
          <AppText style={[styles.statusText, { color: statusColor }]}>
            {verified ? "Verified" : "Pending"}
          </AppText>
        </View>
      )}
      <Ionicons
        name="chevron-forward"
        size={t.iconSizes.xs + 3}
        color={t.colors.textMuted}
      />
    </Pressable>
  );
});

type ProfileAccountCardProps = {
  onLogout: () => void;
  loggingOut: boolean;
  /** Shows a Verified or Pending tag on the KYC row. Leave out to hide the tag. */
  kycVerified?: boolean;
  /**
   * Shows a "Delete account" link when provided. Apple requires apps with
   * account creation to let people delete their account inside the app.
   */
  onDeleteAccount?: () => void;
  /** Ask "Are you sure?" before logging out. Default: true. */
  confirmLogout?: boolean;
};

export const ProfileAccountCard = memo(function ProfileAccountCard({
  onLogout,
  loggingOut,
  kycVerified,
  onDeleteAccount,
  confirmLogout = true,
}: ProfileAccountCardProps) {
  const t = useAppTheme();
  const router = useRouter();

  const styles = useThemedStyles((th) => ({
    list: {
      borderRadius: th.radii.lg,
      borderWidth: th.hairline,
      borderColor: th.colors.cardBorder,
      overflow: "hidden",
    },
    logout: {
      minHeight: th.minTouchTarget + 4,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: th.spacing.sm - 2,
      borderRadius: th.radii.lg,
      borderWidth: 1.5,
      borderColor: th.colors.danger + "55",
      backgroundColor: th.colors.danger + "0D",
    },
    logoutText: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: th.fs(13.5),
      color: th.colors.danger,
    },
    del: {
      alignSelf: "center",
      minHeight: th.minTouchTarget - 8,
      justifyContent: "center",
    },
    delText: {
      fontFamily: "Poppins_500Medium",
      fontSize: th.fs(12),
      color: th.colors.textMuted,
      textDecorationLine: "underline",
    },
  }));

  const go = useCallback(
    (href: Href) => {
      selectionHaptic();
      router.push(href);
    },
    [router],
  );

  const handleLogout = useCallback(() => {
    if (!confirmLogout) {
      onLogout();
      return;
    }
    Alert.alert("Log out", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Log out", style: "destructive", onPress: onLogout },
    ]);
  }, [confirmLogout, onLogout]);

  return (
    <ProfileSection title="Account" icon="settings-outline" tone="#6B7280">
      <View style={styles.list}>
        {ACCOUNT_ROWS.map((row, index) => (
          <AccountRow
            key={row.key}
            row={row}
            first={index === 0}
            verified={kycVerified}
            onPress={go}
          />
        ))}
      </View>

      <PressableOpacity
        onPress={handleLogout}
        disabled={loggingOut}
        accessibilityRole="button"
        accessibilityLabel="Log out"
        accessibilityState={{ busy: loggingOut, disabled: loggingOut }}
        pressedOpacity={0.6}
        style={[styles.logout, { opacity: loggingOut ? 0.6 : 1 }]}
      >
        {loggingOut ? (
          <ActivityIndicator size="small" color={t.colors.danger} />
        ) : (
          <Ionicons
            name="log-out-outline"
            size={t.iconSizes.sm}
            color={t.colors.danger}
          />
        )}
        <AppText style={styles.logoutText}>
          {loggingOut ? "Signing out…" : "Log out"}
        </AppText>
      </PressableOpacity>

      {onDeleteAccount && (
        <Pressable
          onPress={onDeleteAccount}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Delete account"
          style={styles.del}
        >
          <AppText style={styles.delText}>Delete account</AppText>
        </Pressable>
      )}
    </ProfileSection>
  );
});
