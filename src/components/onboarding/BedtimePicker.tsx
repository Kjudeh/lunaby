import Slider from "@react-native-community/slider";
import { StyleSheet, Text, View } from "react-native";

export const BEDTIME_STOPS = [
  "18:00",
  "18:30",
  "19:00",
  "19:30",
  "20:00",
  "20:30",
  "21:00",
  "21:30",
  "22:00",
] as const;

export type BedtimeStop = (typeof BEDTIME_STOPS)[number];

export function formatBedtime(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const period = (h ?? 0) >= 12 ? "PM" : "AM";
  const hour = (h ?? 0) > 12 ? (h ?? 0) - 12 : h ?? 0;
  return `${hour}:${(m ?? 0).toString().padStart(2, "0")} ${period}`;
}

const DEFAULT_INDEX = 3; // 19:30

export interface BedtimePickerProps {
  value: string | null;
  onChange: (time: string) => void;
}

export default function BedtimePicker({ value, onChange }: BedtimePickerProps) {
  const currentIndex = value
    ? Math.max(
        0,
        BEDTIME_STOPS.findIndex((s) => s === value),
      )
    : DEFAULT_INDEX;

  const displayTime = value ?? BEDTIME_STOPS[DEFAULT_INDEX]!;

  function handleValueChange(sliderValue: number) {
    const index = Math.round(sliderValue);
    const stop = BEDTIME_STOPS[index];
    if (stop) onChange(stop);
  }

  return (
    <View style={styles.container} testID="bedtime-picker">
      <Text style={styles.timeDisplay} testID="bedtime-display">
        {formatBedtime(displayTime)}
      </Text>

      <Slider
        style={styles.slider}
        minimumValue={0}
        maximumValue={BEDTIME_STOPS.length - 1}
        step={1}
        value={currentIndex}
        onValueChange={handleValueChange}
        minimumTrackTintColor="#F59E0B" // warm-gold
        maximumTrackTintColor="#4C1D95" // deep-purple
        thumbTintColor="#F59E0B"
        testID="bedtime-slider"
        accessibilityLabel={`Bedtime slider, currently ${formatBedtime(
          displayTime,
        )}`}
      />

      <View style={styles.labels} testID="bedtime-stop-labels">
        {BEDTIME_STOPS.map((stop) => (
          <Text
            key={stop}
            style={[
              styles.stopLabel,
              stop === displayTime && styles.stopLabelActive,
            ]}
            testID={`bedtime-stop-${stop}`}
          >
            {stop === displayTime ? formatBedtime(stop) : "·"}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
  },
  slider: {
    height: 40,
    width: "100%",
  },
  stopLabel: {
    color: "#6B7280",
    fontSize: 10,
    textAlign: "center",
  },
  stopLabelActive: {
    color: "#A78BFA",
    fontWeight: "700",
  },
  labels: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 4,
  },
  timeDisplay: {
    color: "#F9FAFB",
    fontSize: 48,
    fontWeight: "700",
    marginBottom: 16,
    textAlign: "center",
  },
});
