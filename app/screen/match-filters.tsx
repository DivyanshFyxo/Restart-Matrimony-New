import { useRouter } from "expo-router";
import { useState, type ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  countMatchFilters,
  isFilterEnabled,
  NO_MATCH_FILTERS,
  type MatchFilterName,
  type MatchFilters,
} from "@/api/matches/api/matchFilters";
import { useMatchFiltersStore } from "@/api/matches/store/matchFilters.store";
import {
  useDropdownGroup,
  useDropdownOptions,
  useLocationOptions,
} from "@/api/dropdown/useDropdown";
import { FilterChips } from "@/components/matches/FilterChips";
import { AppIcon, type AppIconName } from "@/components/ui/AppIcon";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { RangeSlider } from "@/components/ui/RangeSlider";
import { SelectField } from "@/components/ui/SelectField";
import { useAppTheme } from "@/theme/useAppTheme";
import { navigateBack } from "@/utils/navigation";

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, index) => from + index);

const AGES = range(18, 70);
const HEIGHTS = range(54, 80).map((inches) => Math.round(inches * 2.54));
const LAKH = 100_000;
const INCOMES = [0, 2, 5, 10, 15, 20, 30, 50, 100, 200].map((n) => n * LAKH);

function formatHeight(cm: number): string {
  const inches = Math.round(cm / 2.54);
  return `${Math.floor(inches / 12)}'${inches % 12}"`;
}

function formatIncome(rupees: number): string {
  if (rupees === 0) return "₹0";
  const lakh = rupees / LAKH;
  return lakh >= 100 ? `₹${lakh / 100} Cr` : `₹${lakh} L`;
}

function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon: AppIconName;
  children: ReactNode;
}) {
  const { colors, spacing, radii, ms } = useAppTheme();
  return (
    <View
      style={{
        gap: spacing.lg,
        padding: spacing.lg,
        borderRadius: radii.xl,
        borderWidth: 1,
        borderColor: colors.cardBorder,
        backgroundColor: colors.card,
      }}
    >
      <View
        style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}
      >
        <AppIcon name={icon} size={ms(24)} />
        <AppText variant="h3" accessibilityRole="header">
          {title}
        </AppText>
      </View>
      {children}
    </View>
  );
}

const shows = (...names: MatchFilterName[]) => names.some(isFilterEnabled);

/** Separate, so the long list of cities only loads when this filter is on. */
function LocationSection({
  draft,
  onChange,
}: {
  draft: MatchFilters;
  onChange: (next: Partial<MatchFilters>) => void;
}) {
  const places = useLocationOptions(draft.stateId ?? "");
  return (
    <Section title="Location" icon="location">
      <SelectField
        label="State"
        value={draft.stateId ?? ""}
        options={places.states}
        onChange={(value) =>
          onChange({ stateId: String(value) || undefined, cityId: undefined })
        }
        placeholder="Any state"
      />
      <SelectField
        label="City / District"
        value={draft.cityId ?? ""}
        options={places.cities}
        onChange={(value) => onChange({ cityId: String(value) || undefined })}
        placeholder={draft.stateId ? "Any city" : "Select a state first"}
        disabled={!draft.stateId}
      />
    </Section>
  );
}

/** Choose who Discover shows. Nothing changes until "Show matches" is tapped. */
export default function MatchFiltersScreen() {
  const { colors, spacing } = useAppTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const saved = useMatchFiltersStore((state) => state.filters);
  const setFilters = useMatchFiltersStore((state) => state.setFilters);
  const [draft, setDraft] = useState<MatchFilters>(saved);

  const dropdowns = useDropdownOptions([
    "marital_status",
    "religion",
    "highest_education",
    "occupation",
    "employed_in",
    "diet",
    "habit",
  ]);
  const castesByReligion = useDropdownGroup(
    isFilterEnabled("caste") ? "caste" : undefined,
  );
  const castes = (draft.religion ?? []).flatMap(
    (religion) => castesByReligion[religion] ?? [],
  );
  const count = countMatchFilters(draft);

  const change = (next: Partial<MatchFilters>) =>
    setDraft((current) => ({ ...current, ...next }));

  /** Props for a one-choice field that can be cleared. */
  const pick = (key: "caste" | "education") => ({
    value: draft[key] ?? "",
    onChange: (value: string | string[]) =>
      change({ [key]: String(value) || undefined }),
  });
  /** Props for a field that takes several choices. */
  const pickMany = (key: "maritalStatus" | "religion" | "occupation") => ({
    multiple: true,
    value: draft[key] ?? [],
    onChange: (value: string | string[]) =>
      change({ [key]: value.length > 0 ? [value].flat() : undefined }),
  });
  const chips = (key: "employedIn" | "diet" | "smoke" | "drink") => ({
    selected: draft[key] ? [draft[key]] : [],
    onChange: (selected: string[]) => change({ [key]: selected[0] }),
  });

  const apply = () => {
    if (JSON.stringify(draft) !== JSON.stringify(saved)) setFilters(draft);
    navigateBack(router);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.md,
          paddingTop: insets.top + spacing.sm,
          paddingBottom: spacing.md,
          paddingHorizontal: spacing.lg,
          backgroundColor: colors.background,
          borderBottomWidth: 1,
          borderBottomColor: colors.cardBorder,
        }}
      >
        <IconButton
          icon="close"
          accessibilityLabel="Close without changing filters"
          onPress={() => navigateBack(router)}
        />
        <View style={{ flex: 1 }}>
          <AppText variant="h3" accessibilityRole="header">
            Filter matches
          </AppText>
          <AppText variant="caption" color="textMuted">
            {count === 0
              ? "Showing everyone"
              : `${count} ${count === 1 ? "filter" : "filters"} chosen`}
          </AppText>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}
      >
        {shows("age", "height", "maritalStatus") ? (
          <Section title="Basics" icon="people">
            {/* <Section title="Basics" icon="people"> */}
            {isFilterEnabled("age") ? (
              <RangeSlider
                label="Age"
                steps={AGES}
                min={draft.ageMin}
                max={draft.ageMax}
                onChange={(ageMin, ageMax) => change({ ageMin, ageMax })}
                format={String}
              />
            ) : null}
            {isFilterEnabled("height") ? (
              <RangeSlider
                label="Height"
                steps={HEIGHTS}
                min={draft.heightMin}
                max={draft.heightMax}
                onChange={(heightMin, heightMax) =>
                  change({ heightMin, heightMax })
                }
                format={formatHeight}
              />
            ) : null}
            {isFilterEnabled("maritalStatus") ? (
              <SelectField
                label="Marital status"
                {...pickMany("maritalStatus")}
                options={dropdowns.marital_status}
                placeholder="Any marital status"
              />
            ) : null}
          </Section>
        ) : null}

        {isFilterEnabled("location") ? (
          <LocationSection draft={draft} onChange={change} />
        ) : null}

        {shows("religion", "caste") ? (
          <Section title="Religion & community" icon="faith">
            {isFilterEnabled("religion") ? (
              <SelectField
                label="Religion"
                {...pickMany("religion")}
                onChange={(value) =>
                  change({
                    religion: value.length > 0 ? [value].flat() : undefined,
                    caste: undefined,
                  })
                }
                options={dropdowns.religion}
                placeholder="Any religion"
              />
            ) : null}
            {isFilterEnabled("caste") ? (
              <SelectField
                label="Caste"
                {...pick("caste")}
                options={castes}
                placeholder={
                  draft.religion ? "Any caste" : "Select a religion first"
                }
                disabled={castes.length === 0}
              />
            ) : null}
          </Section>
        ) : null}

        {shows("education", "occupation", "employedIn", "income") ? (
          <Section title="Education & work" icon="education">
            {isFilterEnabled("education") ? (
              <SelectField
                label="Education"
                {...pick("education")}
                options={dropdowns.highest_education}
                placeholder="Any education"
              />
            ) : null}
            {isFilterEnabled("occupation") ? (
              <SelectField
                label="Occupation"
                {...pickMany("occupation")}
                options={dropdowns.occupation}
                placeholder="Any occupation"
              />
            ) : null}
            {isFilterEnabled("employedIn") ? (
              <FilterChips
                label="Employed in"
                options={dropdowns.employed_in}
                {...chips("employedIn")}
              />
            ) : null}
            {isFilterEnabled("income") ? (
              <RangeSlider
                label="Yearly income"
                steps={INCOMES}
                min={draft.incomeMin}
                max={draft.incomeMax}
                onChange={(incomeMin, incomeMax) =>
                  change({ incomeMin, incomeMax })
                }
                format={formatIncome}
              />
            ) : null}
          </Section>
        ) : null}

        {shows("diet", "smoke", "drink") ? (
          <Section title="Lifestyle" icon="lifestyle">
            {isFilterEnabled("diet") ? (
              <FilterChips
                label="Diet"
                options={dropdowns.diet}
                {...chips("diet")}
              />
            ) : null}
            {isFilterEnabled("smoke") ? (
              <FilterChips
                label="Smoking"
                options={dropdowns.habit}
                {...chips("smoke")}
              />
            ) : null}
            {isFilterEnabled("drink") ? (
              <FilterChips
                label="Drinking"
                options={dropdowns.habit}
                {...chips("drink")}
              />
            ) : null}
          </Section>
        ) : null}
      </ScrollView>

      <View
        style={{
          flexDirection: "row",
          gap: spacing.md,
          paddingTop: spacing.md,
          paddingHorizontal: spacing.lg,
          paddingBottom: insets.bottom + spacing.sm,
          borderTopWidth: 1,
          borderTopColor: colors.cardBorder,
          backgroundColor: colors.background,
        }}
      >
        <View style={{ flex: 1 }}>
          <Button
            title="Clear all"
            variant="surface"
            size="md"
            shape="pill"
            disabled={count === 0}
            onPress={() => setDraft(NO_MATCH_FILTERS)}
          />
        </View>
        <View style={{ flex: 2 }}>
          <Button title="Show matches" size="md" shape="pill" onPress={apply} />
        </View>
      </View>
    </View>
  );
}
