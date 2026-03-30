/**
 * BedtimeSlider — horizontal slider from 6:00pm (1080 min) to 10:00pm (1320 min),
 * 30-minute increments, per UX-DR9.
 */
import Slider from "@react-native-community/slider";
import { StyleSheet, Text, View } from "react-native";

export const BEDTIME_MIN = 1080; // 6:00pm
export const BEDTIME_MAX = 1320; // 10:00pm
export const BEDTIME_STEP = 30;

export function formatBedtime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const period = h >= 12 ? "PM" : "AM";
  const displayH = h > 12 ? h - 12 : h === 0 ? 12 : h;
  return `${displayH}:${String(m).padStart(2, "0")} ${period}`;
}

interface BedtimeSliderProps {
  value: number; // minutes since midnight
  onSlidingComplete: (minutes: number) => void;
}

export default function BedtimeSlider({
  value,
  onSlidingComplete,
}: BedtimeSliderProps) {
  const clamped = Math.max(BEDTIME_MIN, Math.min(BEDTIME_MAX, value));

  return (
    <View style={styles.container} testID="bedtime-slider-container">
      <Text
        style={styles.timeLabel}
        testID="bedtime-time-label"
        accessibilityLabel={`Bedtime set to ${formatBedtime(clamped)}`}
      >
        {formatBedtime(clamped)}
      </Text>
      <Slider
        testID="bedtime-slider"
        style={styles.slider}
        minimumValue={BEDTIME_MIN}
        maximumValue={BEDTIME_MAX}
        step={BEDTIME_STEP}
        value={clamped}
        minimumTrackTintColor="#7C3AED"
        maximumTrackTintColor="#374151"
        thumbTintColor="#A78BFA"
        onSlidingComplete={onSlidingComplete}
        accessibilityRole="adjustable"
        accessibilityValue={{
          min: BEDTIME_MIN,
          max: BEDTIME_MAX,
          now: clamped,
          text: formatBedtime(clamped),
        }}
      />
      <View style={styles.rangeRow}>
        <Text style={styles.rangeLabel}>6:00 PM</Text>
        <Text style={styles.rangeLabel}>10:00 PM</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 16, paddingVertical: 8 },
  rangeLabel: { color: "#6B7280", fontSize: 11 },
  rangeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 4,
  },
  slider: { height: 40, width: "100%" },
  timeLabel: {
    color: "#E0E7FF",
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 8,
    textAlign: "center",
  },
});
