import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import RoxyAvatar from "@/components/avatar/RoxyAvatar";
import BedtimePicker, {
  BEDTIME_STOPS,
} from "@/components/onboarding/BedtimePicker";

const DEFAULT_BEDTIME = BEDTIME_STOPS[3]!; // 19:30

export default function BedtimeScreen() {
  const router = useRouter();
  const [bedtime, setBedtime] = useState<string>(DEFAULT_BEDTIME);

  function handleSet() {
    router.push({
      pathname: "/(child)/onboarding/reveal",
      params: { bedtime },
    });
  }

  function handleSkip() {
    router.push({
      pathname: "/(child)/onboarding/reveal",
      params: { bedtime: "" },
    });
  }

  return (
    <View style={styles.container}>
      <View style={styles.roxyContainer}>
        <RoxyAvatar animation="wave" loop style={styles.roxy} />
      </View>

      <Text style={styles.title}>When is bedtime?</Text>
      <Text style={styles.subtitle}>
        We&apos;ll send a gentle reminder before the stories begin.
      </Text>

      <BedtimePicker value={bedtime} onChange={setBedtime} />

      <Pressable
        style={styles.button}
        onPress={handleSet}
        testID="bedtime-set-button"
      >
        <Text style={styles.buttonText}>Set Bedtime</Text>
      </Pressable>

      <Pressable
        style={styles.skipButton}
        onPress={handleSkip}
        testID="bedtime-skip-button"
      >
        <Text style={styles.skipText}>Skip for now</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    backgroundColor: "#7C3AED",
    borderRadius: 12,
    marginTop: 24,
    paddingVertical: 14,
  },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  container: {
    backgroundColor: "#0B0E1A",
    flex: 1,
    padding: 24,
    paddingTop: 32,
  },
  roxy: { height: 120, width: 120 },
  roxyContainer: { alignItems: "center", marginBottom: 16 },
  skipButton: {
    alignItems: "center",
    marginTop: 16,
    paddingVertical: 8,
  },
  skipText: { color: "#9CA3AF", fontSize: 15 },
  subtitle: {
    color: "#9CA3AF",
    fontSize: 15,
    marginBottom: 32,
    textAlign: "center",
  },
  title: {
    color: "#F9FAFB",
    fontSize: 26,
    fontWeight: "700",
    marginBottom: 6,
    textAlign: "center",
  },
});
