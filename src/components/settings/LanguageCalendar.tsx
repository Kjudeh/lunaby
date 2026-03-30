/**
 * LanguageCalendar — weekly language schedule picker (Story 9.6).
 */
import { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import {
  buildPreset,
  todayKey,
  type CalendarPreset,
  type DayKey,
  type LanguageCalendar,
} from "@/services/LanguageSchedulerService";

const DAY_LABELS: { key: DayKey; short: string }[] = [
  { key: "mon", short: "M" },
  { key: "tue", short: "T" },
  { key: "wed", short: "W" },
  { key: "thu", short: "T" },
  { key: "fri", short: "F" },
  { key: "sat", short: "S" },
  { key: "sun", short: "S" },
];

const PRESETS: { id: CalendarPreset; label: string }[] = [
  { id: "english_only", label: "English only" },
  { id: "70_30", label: "70/30" },
  { id: "50_50", label: "50/50" },
  { id: "custom", label: "Custom" },
];

const LANG_OPTIONS = ["en", "es", "fr", "ar", "de", "pt"];

interface Props {
  value: LanguageCalendar;
  onChange: (cal: LanguageCalendar) => void;
  langA?: string;
  langB?: string;
  testID?: string;
}

export default function LanguageCalendarPicker({
  value,
  onChange,
  langA = "en",
  langB = "es",
  testID = "language-calendar",
}: Props) {
  const [activePreset, setActivePreset] = useState<CalendarPreset>("custom");
  const today = todayKey();

  function handlePreset(preset: CalendarPreset) {
    setActivePreset(preset);
    if (preset !== "custom") {
      onChange(buildPreset(preset, langA, langB));
    }
  }

  function handleDayChange(day: DayKey, lang: string) {
    setActivePreset("custom");
    onChange({ ...value, [day]: lang });
  }

  return (
    <View testID={testID}>
      {/* Preset row */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.presetRow}
        testID="calendar-preset-row"
      >
        {PRESETS.map((p) => (
          <Pressable
            key={p.id}
            style={[
              styles.presetBtn,
              activePreset === p.id && styles.presetBtnActive,
            ]}
            onPress={() => handlePreset(p.id)}
            testID={`preset-${p.id}`}
          >
            <Text
              style={[
                styles.presetLabel,
                activePreset === p.id && styles.presetLabelActive,
              ]}
            >
              {p.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Day columns */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        testID="calendar-day-row"
      >
        {DAY_LABELS.map(({ key, short }) => {
          const isToday = key === today;
          const selectedLang = value[key] ?? langA;
          return (
            <View
              key={key}
              style={[styles.dayCol, isToday && styles.dayColToday]}
              testID={`day-col-${key}`}
            >
              <Text style={[styles.dayHeader, isToday && styles.dayHeaderToday]}>
                {short}
              </Text>
              <ScrollView style={styles.langScroll} nestedScrollEnabled>
                {LANG_OPTIONS.map((lang) => (
                  <Pressable
                    key={lang}
                    style={[
                      styles.langOption,
                      selectedLang === lang && styles.langOptionActive,
                    ]}
                    onPress={() => handleDayChange(key, lang)}
                    testID={`day-${key}-lang-${lang}`}
                  >
                    <Text
                      style={[
                        styles.langOptionText,
                        selectedLang === lang && styles.langOptionTextActive,
                      ]}
                    >
                      {lang.toUpperCase()}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  dayCol: {
    alignItems: "center",
    borderColor: "#1F2937",
    borderRadius: 8,
    borderWidth: 1,
    marginRight: 6,
    paddingBottom: 8,
    width: 48,
  },
  dayColToday: { borderColor: "#7C3AED" },
  dayHeader: {
    color: "#9CA3AF",
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 6,
    marginTop: 8,
  },
  dayHeaderToday: { color: "#A78BFA" },
  langOption: {
    alignItems: "center",
    borderRadius: 4,
    marginBottom: 2,
    paddingVertical: 4,
    width: "100%",
  },
  langOptionActive: { backgroundColor: "#4C1D95" },
  langOptionText: { color: "#6B7280", fontSize: 10 },
  langOptionTextActive: { color: "#DDD6FE", fontWeight: "700" },
  langScroll: { maxHeight: 160, width: "100%" },
  presetBtn: {
    borderColor: "#374151",
    borderRadius: 8,
    borderWidth: 1,
    marginRight: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  presetBtnActive: { backgroundColor: "#4C1D95", borderColor: "#7C3AED" },
  presetLabel: { color: "#9CA3AF", fontSize: 12 },
  presetLabelActive: { color: "#DDD6FE", fontWeight: "600" },
  presetRow: { marginBottom: 12 },
});
