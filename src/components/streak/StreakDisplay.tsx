/**
 * StreakDisplay — shows the child's current streak and best streak.
 * Hidden when currentStreak === 0.
 */
import { StyleSheet, Text, View } from "react-native";

interface StreakDisplayProps {
  currentStreak: number;
  bestStreak: number;
  testID?: string;
}

export default function StreakDisplay({
  currentStreak,
  bestStreak,
  testID = "streak-display",
}: StreakDisplayProps) {
  if (currentStreak === 0) return null;

  return (
    <View style={styles.container} testID={testID}>
      <View style={styles.current} testID="streak-current">
        <Text style={styles.flame}>🔥</Text>
        <Text style={styles.count} testID="streak-count">
          {currentStreak}
        </Text>
        <Text style={styles.label}>
          {currentStreak === 1 ? "night in a row" : "nights in a row"}
        </Text>
      </View>
      {bestStreak > 0 && (
        <Text style={styles.best} testID="streak-best">
          Best: {bestStreak}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  best: { color: "#6B7280", fontSize: 11, marginTop: 4 },
  container: {
    alignItems: "center",
    paddingBottom: 8,
    paddingTop: 4,
  },
  count: {
    color: "#F59E0B",
    fontSize: 28,
    fontWeight: "800",
    marginHorizontal: 4,
  },
  current: {
    alignItems: "center",
    flexDirection: "row",
  },
  flame: { fontSize: 24 },
  label: { color: "#E0E7FF", fontSize: 13 },
});
