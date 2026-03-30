/**
 * StreakWidget — Mon–Sun weekly consistency dots.
 * Filled dot = listened that day; empty = missed; today gets a subtle ring.
 */
import { StyleSheet, Text, View } from "react-native";

const DAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"];

interface Props {
  /** [Mon=0 … Sun=6] — true means the child listened that day */
  days: boolean[];
  testID?: string;
}

export default function StreakWidget({ days, testID }: Props) {
  const todayDotIndex = (new Date().getDay() + 6) % 7; // 0=Mon … 6=Sun

  return (
    <View style={styles.row} testID={testID ?? "streak-widget"}>
      {DAY_LABELS.map((label, i) => {
        const listened = days[i] ?? false;
        const isToday = i === todayDotIndex;
        return (
          <View key={i} style={styles.dayCol}>
            <View
              style={[
                styles.dot,
                listened ? styles.dotFilled : styles.dotEmpty,
                isToday && styles.dotToday,
              ]}
              testID={`streak-dot-${i}`}
            />
            <Text style={styles.label}>{label}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  dayCol: { alignItems: "center", gap: 2 },
  dot: { borderRadius: 5, height: 10, width: 10 },
  dotEmpty: { backgroundColor: "#374151" },
  dotFilled: { backgroundColor: "#6C63FF" },
  dotToday: { borderColor: "#A78BFA", borderWidth: 1.5 },
  label: { color: "#6B7280", fontSize: 9, fontWeight: "600" },
  row: { flexDirection: "row", gap: 6, justifyContent: "center" },
});
