/**
 * ChurnReEngagementScreen — warm re-engagement screen shown after 5+ days away.
 *
 * No discount, panic copy, or subscription language. Exact message copy required.
 * Roxy sad/waiting Lottie + stars-drift atmospheric background.
 */
import { Pressable, StyleSheet, Text, View } from "react-native";
import LottieView from "lottie-react-native";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const ropySleepSource = require("@/../assets/animations/roxy-sleep.json");
// eslint-disable-next-line @typescript-eslint/no-require-imports
const starsDriftSource = require("@/../assets/animations/stars-drift.json");

interface ChurnReEngagementScreenProps {
  childName?: string;
  onDismiss: () => void;
  testID?: string;
}

export default function ChurnReEngagementScreen({
  childName,
  onDismiss,
  testID = "churn-screen",
}: ChurnReEngagementScreenProps) {
  const greeting = childName ? `Hi ${childName}` : "Hi there";
  const message = `${greeting}... it's been a little while. I've been saving a very special story for you. No rush. I'll be here. 🌙`;

  return (
    <View style={styles.container} testID={testID}>
      {/* Atmospheric background animation */}
      <LottieView
        source={starsDriftSource}
        renderMode="HARDWARE"
        autoPlay
        loop
        style={styles.starsDrift}
        testID="stars-drift-lottie"
      />

      {/* Companion sleeping animation */}
      <LottieView
        source={ropySleepSource}
        renderMode="HARDWARE"
        autoPlay
        loop
        style={styles.companion}
        testID="roxy-sleep-lottie"
      />

      {/* Message */}
      <Text style={styles.message} testID="churn-message">
        {message}
      </Text>

      {/* CTA */}
      <Pressable
        style={styles.cta}
        onPress={onDismiss}
        testID="churn-cta"
        accessibilityRole="button"
        accessibilityLabel="Come back home"
      >
        <Text style={styles.ctaText}>Come back home</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  companion: {
    height: 240,
    marginBottom: 32,
    width: 240,
  },
  container: {
    alignItems: "center",
    backgroundColor: "#060814",
    bottom: 0,
    justifyContent: "center",
    left: 0,
    paddingHorizontal: 32,
    position: "absolute",
    right: 0,
    top: 0,
  },
  cta: {
    alignItems: "center",
    backgroundColor: "#F59E0B",
    borderRadius: 16,
    marginTop: 8,
    minHeight: 56,
    justifyContent: "center",
    paddingHorizontal: 40,
    paddingVertical: 16,
    width: "100%",
  },
  ctaText: {
    color: "#1C1917",
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  message: {
    color: "#E0E7FF",
    fontSize: 20,
    lineHeight: 30,
    marginBottom: 40,
    textAlign: "center",
  },
  starsDrift: {
    bottom: 0,
    left: 0,
    opacity: 0.3,
    position: "absolute",
    right: 0,
    top: 0,
  },
});
