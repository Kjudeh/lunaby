/**
 * SleepChart — displays sleep insights: average sleep time, sweet-spot mood
 * pills, and the weekly M T W T F S S calendar.
 */
import { StyleSheet, Text, View } from "react-native";

import { MOODS } from "@/constants/moods";
import type { StoryMood } from "@/constants/moods";
import type { SleepInsightsData } from "@/stores/parentStore";
import { getMostRecentMonday } from "@/stores/parentStore";

const DAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"];

function todayDotIndex(): number {
  // JS: 0=Sun,1=Mon,...,6=Sat → convert to 0=Mon index
  return (new Date().getDay() + 6) % 7;
}

function isFutureDay(index: number): boolean {
  const monday = getMostRecentMonday();
  const d = new Date(monday);
  d.setDate(d.getDate() + index);
  d.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return d > today;
}

interface WeeklyCalendarProps {
  days: boolean[];
}

function WeeklyCalendar({ days }: WeeklyCalendarProps) {
  const todayIdx = todayDotIndex();
  return (
    <View testID="weekly-calendar" style={styles.calendarRow}>
      {DAY_LABELS.map((label, i) => {
        const isToday = i === todayIdx;
        const future = isFutureDay(i);
        const had = days[i] ?? false;
        return (
          <View key={i} style={styles.calendarCell}>
            <Text style={styles.calendarDayLabel}>{label}</Text>
            <View
              style={[
                styles.calendarDot,
                isToday && styles.calendarDotToday,
              ]}
            >
              {future ? (
                <Text style={styles.calendarDash}>–</Text>
              ) : (
                <Text
                  style={[
                    styles.calendarMark,
                    had ? styles.calendarCheck : styles.calendarCross,
                  ]}
                  testID={`calendar-day-${i}`}
                >
                  {had ? "✓" : "✗"}
                </Text>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

interface MoodPillProps {
  mood: StoryMood;
}

function MoodPill({ mood }: MoodPillProps) {
  const meta = MOODS.find((m) => m.id === mood);
  const label = meta?.label ?? mood;
  const emoji = meta?.emoji ?? "";
  return (
    <View
      style={styles.moodPill}
      accessibilityLabel={`Sweet spot mood: ${label}`}
      testID={`mood-pill-${mood}`}
    >
      <Text style={styles.moodPillText}>{emoji} {label}</Text>
    </View>
  );
}

interface SleepChartProps {
  data: SleepInsightsData;
  childName: string;
}

export default function SleepChart({ data, childName }: SleepChartProps) {
  return (
    <View testID="sleep-chart" style={styles.container}>
      {/* Average sleep time */}
      <View style={styles.avgTimeCard} testID="avg-sleep-time-card">
        <Text style={styles.avgTimeText} testID="avg-sleep-time">
          {childName} usually falls asleep by {data.averageSleepTime}
        </Text>
        <Text style={styles.avgTimeLabel}>average sleep time</Text>
      </View>

      {/* Sweet-spot mood pills */}
      {data.sweetSpotMoods.length > 0 && (
        <View style={styles.moodSection} testID="sweet-spot-moods">
          <Text style={styles.sectionLabel}>Sweet spot moods</Text>
          <View style={styles.moodPills}>
            {data.sweetSpotMoods.map((mood) => (
              <MoodPill key={mood} mood={mood} />
            ))}
          </View>
        </View>
      )}

      {/* Weekly calendar */}
      <View style={styles.calendarSection}>
        <Text style={styles.sectionLabel}>This week</Text>
        <WeeklyCalendar days={data.weeklyCalendar} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  avgTimeCard: {
    backgroundColor: "#1E1B4B",
    borderRadius: 12,
    marginBottom: 16,
    padding: 20,
  },
  avgTimeLabel: { color: "#A5B4FC", fontSize: 12, marginTop: 4 },
  avgTimeText: { color: "#E0E7FF", fontSize: 18, fontWeight: "700" },
  calendarCell: { alignItems: "center", flex: 1 },
  calendarCheck: { color: "#4CAF50" },
  calendarCross: { color: "#BDBDBD" },
  calendarDash: { color: "#555", fontSize: 12 },
  calendarDayLabel: {
    color: "#9CA3AF",
    fontSize: 11,
    fontWeight: "600",
    marginBottom: 6,
  },
  calendarDot: {
    alignItems: "center",
    borderRadius: 16,
    height: 32,
    justifyContent: "center",
    width: 32,
  },
  calendarDotToday: { borderColor: "#A78BFA", borderWidth: 1.5 },
  calendarMark: { fontSize: 14, fontWeight: "700" },
  calendarRow: { flexDirection: "row", justifyContent: "space-between" },
  calendarSection: { marginTop: 4 },
  container: { padding: 16 },
  moodPill: {
    backgroundColor: "#312E81",
    borderRadius: 20,
    marginRight: 8,
    marginTop: 8,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  moodPillText: { color: "#C7D2FE", fontSize: 13 },
  moodPills: { flexDirection: "row", flexWrap: "wrap" },
  moodSection: { marginBottom: 16 },
  sectionLabel: {
    color: "#9CA3AF",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 8,
    textTransform: "uppercase",
  },
});
