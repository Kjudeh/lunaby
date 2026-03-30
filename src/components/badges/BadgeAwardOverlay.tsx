/**
 * BadgeAwardOverlay — full-screen confetti celebration shown when a badge is awarded.
 * Auto-dismisses after 3s or on tap. Handles a queue of multiple badges sequentially.
 */
import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import LottieView from "lottie-react-native";

import type { BadgeAward } from "@/services/progression/BadgeEvaluator";
import { pickBadgeAwardText, pickGlobeTrotterAwardText } from "@/constants/badgeCopy";
import type { DreamBadgeId, GlobeTrotterId } from "@/constants/badgeCopy";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const confettiSource = require("@/../assets/animations/confetti.json");

interface BadgeAwardOverlayProps {
  queue: BadgeAward[];
  childName: string;
  locale?: string;
  onDismiss: () => void;
  testID?: string;
}

export default function BadgeAwardOverlay({
  queue,
  childName,
  locale = "en",
  onDismiss,
  testID = "badge-award-overlay",
}: BadgeAwardOverlayProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // P-2: Store queue.length in a ref so advance() always reads the latest value
  const queueLengthRef = useRef(queue.length);
  queueLengthRef.current = queue.length;

  const current = queue[currentIndex];

  useEffect(() => {
    if (!current) {
      onDismiss();
      return;
    }
    timerRef.current = setTimeout(() => advance(), 3000);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, current]);

  function advance() {
    if (timerRef.current) clearTimeout(timerRef.current);
    // P-2: Use functional updater — reads latest index, avoids stale closure on double-tap
    setCurrentIndex((prev) => {
      if (prev < queueLengthRef.current - 1) {
        return prev + 1;
      }
      // Schedule dismiss after state update settles
      setTimeout(onDismiss, 0);
      return prev;
    });
  }

  if (!current) return null;

  const celebrationLocale = current.celebrationLocale ?? locale;
  const celebrationText =
    current.badgeType === "globe_trotter"
      ? pickGlobeTrotterAwardText(current.badgeId as GlobeTrotterId, childName, celebrationLocale)
      : pickBadgeAwardText(current.badgeId as DreamBadgeId, childName, celebrationLocale);

  return (
    <Pressable
      style={styles.overlay}
      onPress={advance}
      testID={testID}
    >
      <LottieView
        source={confettiSource}
        autoPlay
        loop={false}
        renderMode="HARDWARE"
        style={styles.confetti}
        testID="confetti-lottie"
      />
      <View style={styles.card} testID="badge-card">
        <Text style={styles.badgeIcon} testID="badge-icon">
          {current.icon}
        </Text>
        <Text style={styles.badgeName} testID="badge-name">
          {current.badgeName}
        </Text>
        <Text style={styles.celebrationText} testID="badge-celebration-text">
          {celebrationText}
        </Text>
        {queue.length > 1 && (
          <Text style={styles.counter} testID="badge-counter">
            {currentIndex + 1} / {queue.length}
          </Text>
        )}
        <Text style={styles.hint}>Tap to continue</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badgeIcon: { fontSize: 56, marginBottom: 8 },
  badgeName: {
    color: "#F9FAFB",
    fontSize: 22,
    fontWeight: "800",
    marginBottom: 8,
  },
  card: {
    alignItems: "center",
    backgroundColor: "rgba(30, 10, 71, 0.95)",
    borderRadius: 24,
    maxWidth: 320,
    padding: 32,
    width: "85%",
  },
  celebrationText: {
    color: "#E0E7FF",
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 12,
    textAlign: "center",
  },
  confetti: {
    bottom: 0,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  counter: { color: "#9CA3AF", fontSize: 12, marginBottom: 4 },
  hint: { color: "#6B7280", fontSize: 12 },
  overlay: {
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.8)",
    bottom: 0,
    justifyContent: "center",
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
});
