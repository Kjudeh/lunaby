/**
 * Settings tab — per-child listening preferences (10 settings + bedtime slider).
 */
import { useLocalSearchParams } from "expo-router";
import { useEffect } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";

import BedtimeSlider from "@/components/parent/BedtimeSlider";
import { SUPPORTED_LANGUAGES } from "@/constants/languages";
import type { ChildSettings, PlaybackSpeed } from "@/stores/parentStore";
import { useParentStore } from "@/stores/parentStore";

const STORIES_PER_NIGHT_OPTIONS: Array<{ value: number | null; label: string }> =
  [
    { value: 1, label: "1" },
    { value: 2, label: "2" },
    { value: 3, label: "3" },
    { value: 4, label: "4" },
    { value: 5, label: "5" },
    { value: null, label: "Unlimited" },
  ];

const MAX_LISTENING_OPTIONS: Array<{ value: number | null; label: string }> = [
  { value: 15, label: "15 min" },
  { value: 30, label: "30 min" },
  { value: 45, label: "45 min" },
  { value: 60, label: "60 min" },
  { value: null, label: "Unlimited" },
];

const SPEED_OPTIONS: Array<{ value: PlaybackSpeed; label: string }> = [
  { value: "turtle", label: "🐢 Turtle" },
  { value: "normal", label: "Normal" },
  { value: "rabbit", label: "🐇 Rabbit" },
];

function SettingsSkeleton() {
  return (
    <View testID="settings-skeleton">
      {[0, 1, 2, 3, 4].map((i) => (
        <View key={i} style={styles.skeletonRow} />
      ))}
    </View>
  );
}

function SectionHeader({ title }: { title: string }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  );
}

function SettingRow({
  label,
  children,
  subLabel,
}: {
  label: string;
  children: React.ReactNode;
  subLabel?: string;
}) {
  return (
    <View style={styles.settingRow}>
      <View style={styles.settingLabelWrap}>
        <Text style={styles.settingLabel}>{label}</Text>
        {subLabel ? (
          <Text style={styles.settingSubLabel}>{subLabel}</Text>
        ) : null}
      </View>
      {children}
    </View>
  );
}

function SegmentedControl<T>({
  options,
  value,
  onChange,
  testIDPrefix,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (v: T) => void;
  testIDPrefix: string;
}) {
  return (
    <View style={styles.segmented}>
      {options.map((opt) => (
        <Pressable
          key={String(opt.value)}
          style={[
            styles.segmentBtn,
            value === opt.value && styles.segmentBtnActive,
          ]}
          onPress={() => onChange(opt.value)}
          testID={`${testIDPrefix}-${String(opt.value)}`}
        >
          <Text
            style={[
              styles.segmentText,
              value === opt.value && styles.segmentTextActive,
            ]}
          >
            {opt.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

function LanguagePicker({
  value,
  onChange,
  includeNone,
  testID,
}: {
  value: string | null;
  onChange: (code: string | null) => void;
  includeNone?: boolean;
  testID: string;
}) {
  const options = includeNone
    ? [{ code: null as string | null, label: "None", flag: "—" }, ...SUPPORTED_LANGUAGES]
    : [...SUPPORTED_LANGUAGES];

  return (
    <View style={styles.langPicker} testID={testID}>
      {options.map((lang) => (
        <Pressable
          key={String(lang.code)}
          style={[
            styles.langBtn,
            value === lang.code && styles.langBtnActive,
          ]}
          onPress={() => onChange(lang.code)}
          testID={`${testID}-${String(lang.code)}`}
        >
          <Text style={styles.langFlag}>{lang.flag}</Text>
          <Text
            style={[
              styles.langLabel,
              value === lang.code && styles.langLabelActive,
            ]}
          >
            {lang.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

export default function ChildSettingsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const childId = id ?? "";

  const { state, fetchChildSettings, updateChildSetting, saveChildBedtime } =
    useParentStore();

  const slice = state.childSettings[childId];
  const loadingState = slice?.loadingState ?? "idle";
  const settings = slice?.data ?? null;

  useEffect(() => {
    void fetchChildSettings(childId);
  }, [childId, fetchChildSettings]);

  async function handleChange<K extends keyof ChildSettings>(
    key: K,
    value: ChildSettings[K],
  ) {
    await updateChildSetting(childId, key, value);
  }

  const isLoading = loadingState === "idle" || loadingState === "loading";

  return (
    <View style={styles.container} testID="child-settings-screen">
      {isLoading && !settings ? (
        <ScrollView>
          <SettingsSkeleton />
        </ScrollView>
      ) : loadingState === "error" ? (
        <View style={styles.errorBanner} testID="settings-load-error">
          <Text style={styles.errorText}>
            Couldn&apos;t load settings. Pull to refresh.
          </Text>
        </View>
      ) : settings ? (
        <ScrollView contentContainerStyle={styles.scroll}>
          {/* ── Bedtime ─────────────────────────────────────────────── */}
          <SectionHeader title="Bedtime" />
          <BedtimeSlider
            value={settings.bedtimeMinutes}
            onSlidingComplete={(mins) =>
              void saveChildBedtime(childId, mins)
            }
          />

          {/* ── Story limits ─────────────────────────────────────────── */}
          <SectionHeader title="Story Limits" />
          <View style={styles.segmentedSection}>
            <Text style={styles.segmentedLabel}>Stories per night</Text>
            <SegmentedControl
              options={STORIES_PER_NIGHT_OPTIONS}
              value={settings.storiesPerNight}
              onChange={(v) => void handleChange("storiesPerNight", v)}
              testIDPrefix="stories-per-night"
            />
          </View>
          <SettingRow label="One more story">
            <Switch
              testID="one-more-story-switch"
              value={settings.oneMoreStoryEnabled}
              onValueChange={(v) => void handleChange("oneMoreStoryEnabled", v)}
              trackColor={{ true: "#7C3AED" }}
              thumbColor="#A78BFA"
            />
          </SettingRow>
          <View style={styles.segmentedSection}>
            <Text style={styles.segmentedLabel}>Max listening time</Text>
            <SegmentedControl
              options={MAX_LISTENING_OPTIONS}
              value={settings.maxListeningMinutes}
              onChange={(v) => void handleChange("maxListeningMinutes", v)}
              testIDPrefix="max-listening"
            />
          </View>

          {/* ── Playback ─────────────────────────────────────────────── */}
          <SectionHeader title="Playback" />
          <View style={styles.segmentedSection}>
            <Text style={styles.segmentedLabel}>Playback speed</Text>
            <SegmentedControl
              options={SPEED_OPTIONS}
              value={settings.playbackSpeed}
              onChange={(v) => void handleChange("playbackSpeed", v)}
              testIDPrefix="playback-speed"
            />
          </View>
          <SettingRow
            label="Ambient sounds"
          >
            <Switch
              testID="ambient-sounds-switch"
              value={settings.ambientSoundsEnabled}
              onValueChange={(v) =>
                void handleChange("ambientSoundsEnabled", v)
              }
              trackColor={{ true: "#7C3AED" }}
              thumbColor="#A78BFA"
            />
          </SettingRow>
          <SettingRow
            label="Whisper mode"
            subLabel="Narration softens in the final 2 minutes"
          >
            <Switch
              testID="whisper-mode-switch"
              value={settings.whisperModeEnabled}
              onValueChange={(v) => void handleChange("whisperModeEnabled", v)}
              trackColor={{ true: "#7C3AED" }}
              thumbColor="#A78BFA"
            />
          </SettingRow>

          {/* ── Screen ───────────────────────────────────────────────── */}
          <SectionHeader title="Screen" />
          <SettingRow label="Auto-dim during stories">
            <Switch
              testID="auto-dim-switch"
              value={settings.autoDimEnabled}
              onValueChange={(v) => void handleChange("autoDimEnabled", v)}
              trackColor={{ true: "#7C3AED" }}
              thumbColor="#A78BFA"
            />
          </SettingRow>

          {/* ── Language ─────────────────────────────────────────────── */}
          <SectionHeader title="Language" />
          <View style={styles.langSection}>
            <Text style={styles.segmentedLabel}>Primary language</Text>
            <LanguagePicker
              value={settings.primaryLanguage}
              onChange={(v) =>
                void handleChange("primaryLanguage", v ?? "en")
              }
              testID="primary-language-picker"
            />
          </View>
          <View style={styles.langSection}>
            <Text style={styles.segmentedLabel}>Secondary language</Text>
            <LanguagePicker
              value={settings.secondaryLanguage}
              onChange={(v) => void handleChange("secondaryLanguage", v)}
              includeNone
              testID="secondary-language-picker"
            />
          </View>

          {/* ── Bilingual Story Mode ─────────────────────────────────── */}
          <SectionHeader title="Bilingual Story Mode" />
          <SettingRow
            label="Bilingual mode"
            subLabel="Narration alternates between two languages"
          >
            <Switch
              testID="bilingual-mode-switch"
              value={settings.bilingualModeEnabled ?? false}
              onValueChange={(v) =>
                void handleChange("bilingualModeEnabled", v)
              }
              trackColor={{ true: "#7C3AED" }}
              thumbColor="#A78BFA"
            />
          </SettingRow>
          {settings.bilingualModeEnabled && (
            <View style={styles.segmentedSection} testID="bilingual-ratio-picker">
              <Text style={styles.segmentedLabel}>Language ratio</Text>
              <SegmentedControl
                options={[
                  { value: "50/50" as const, label: "50/50" },
                  { value: "70/30" as const, label: "70/30" },
                  { value: "90/10" as const, label: "90/10" },
                ]}
                value={settings.bilingualRatio ?? "50/50"}
                onChange={(v) => void handleChange("bilingualRatio", v)}
                testIDPrefix="bilingual-ratio"
              />
            </View>
          )}
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: "#0B0E1A", flex: 1 },
  errorBanner: {
    backgroundColor: "#7F1D1D",
    borderRadius: 10,
    margin: 16,
    padding: 16,
  },
  errorText: { color: "#FCA5A5", fontSize: 14 },
  langBtn: {
    alignItems: "center",
    borderColor: "#374151",
    borderRadius: 8,
    borderWidth: 1,
    marginRight: 6,
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  langBtnActive: { backgroundColor: "#4C1D95", borderColor: "#7C3AED" },
  langFlag: { fontSize: 16 },
  langLabel: { color: "#9CA3AF", fontSize: 10, marginTop: 2 },
  langLabelActive: { color: "#DDD6FE" },
  langPicker: { flexDirection: "row", flexWrap: "wrap", paddingBottom: 8 },
  langSection: { paddingHorizontal: 16, paddingVertical: 10 },
  scroll: { paddingBottom: 40 },
  sectionHeader: {
    borderBottomColor: "#1F2937",
    borderBottomWidth: 1,
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  sectionTitle: {
    color: "#9CA3AF",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  segmentBtn: {
    borderColor: "#374151",
    borderRadius: 6,
    borderWidth: 1,
    flex: 1,
    paddingVertical: 6,
  },
  segmentBtnActive: { backgroundColor: "#4C1D95", borderColor: "#7C3AED" },
  segmented: { flexDirection: "row", gap: 4 },
  segmentedLabel: {
    color: "#9CA3AF",
    fontSize: 12,
    marginBottom: 6,
  },
  segmentedSection: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  segmentText: { color: "#9CA3AF", fontSize: 11, textAlign: "center" },
  segmentTextActive: { color: "#DDD6FE", fontWeight: "600" },
  settingLabel: { color: "#E0E7FF", fontSize: 14 },
  settingLabelWrap: { flex: 1 },
  settingRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  settingSubLabel: { color: "#6B7280", fontSize: 11, marginTop: 2 },
  skeletonRow: {
    backgroundColor: "#111827",
    borderRadius: 8,
    height: 52,
    marginHorizontal: 16,
    marginVertical: 4,
    opacity: 0.5,
  },
});
