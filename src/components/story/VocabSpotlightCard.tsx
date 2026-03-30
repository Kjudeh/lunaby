/**
 * VocabSpotlightCard — mid-story vocabulary card overlay (Story 9.4).
 * Auto-dismisses after 4s or on tap. Gentle fade+scale animation via Animated API.
 */
import { Image } from "expo-image";
import { useEffect, useRef } from "react";
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import type { VocabEntry } from "@/types/story";

const AUTO_DISMISS_MS = 4000;

interface Props {
  entry: VocabEntry;
  /** Called when the card is dismissed (auto or manual). Audio resumes in caller. */
  onDismiss: () => void;
  testID?: string;
}

export default function VocabSpotlightCard({
  entry,
  onDismiss,
  testID = "vocab-spotlight-card",
}: Props) {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.85)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // P-5: Keep a ref to onDismiss so the auto-dismiss timer always calls the latest version.
  const onDismissRef = useRef(onDismiss);
  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  // Fade + scale in on mount
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        useNativeDriver: true,
        damping: 14,
        stiffness: 120,
      }),
    ]).start();

    timerRef.current = setTimeout(() => {
      handleDismiss();
    }, AUTO_DISMISS_MS);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function handleDismiss() {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    onDismissRef.current();
  }

  return (
    <Modal
      transparent
      animationType="none"
      visible
      onRequestClose={handleDismiss}
      accessibilityViewIsModal
      testID={`${testID}-modal`}
    >
      <Pressable
        style={styles.backdrop}
        onPress={handleDismiss}
        testID={`${testID}-backdrop`}
      />
      <View style={styles.centerer} pointerEvents="box-none">
        <Animated.View
          style={[styles.card, { opacity, transform: [{ scale }] }]}
          testID={testID}
          accessibilityLabel={`${entry.word}: ${entry.translation}`}
        >
          {/* Illustration */}
          <Image
            source={{ uri: entry.illustrationUrl }}
            style={styles.illustration}
            contentFit="cover"
            testID="vocab-card-illustration"
          />

          {/* Word in story language */}
          <Text style={styles.word} testID="vocab-card-word">
            {entry.word}
          </Text>

          {/* Translation */}
          <Text style={styles.translation} testID="vocab-card-translation">
            {entry.translation}
          </Text>

          {/* Dismiss hint */}
          <Pressable
            style={styles.dismissButton}
            onPress={handleDismiss}
            testID="vocab-card-dismiss"
          >
            <Text style={styles.dismissText}>
              {`Tap to continue · ${AUTO_DISMISS_MS / 1000}s`}
            </Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  card: {
    alignItems: "center",
    backgroundColor: "#1A1D2E",
    borderRadius: 20,
    elevation: 8,
    marginHorizontal: 32,
    paddingBottom: 24,
    paddingHorizontal: 24,
    paddingTop: 0,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
  centerer: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    pointerEvents: "box-none",
  },
  dismissButton: { marginTop: 16 },
  dismissText: { color: "#6B7280", fontSize: 12 },
  illustration: {
    borderRadius: 12,
    height: 150,
    marginBottom: 16,
    marginTop: 24,
    width: 150,
  },
  translation: {
    color: "#A78BFA",
    fontSize: 18,
    marginTop: 4,
  },
  word: {
    color: "#F9FAFB",
    fontSize: 28,
    fontWeight: "700",
  },
});
