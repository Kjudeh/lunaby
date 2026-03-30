/**
 * HandoffTransition — full-screen overlay shown when Handoff Mode switches
 * to the next child's profile. Auto-dismisses after 2000ms or on tap.
 */
import { useEffect, useRef } from "react";
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
} from "react-native";

interface HandoffTransitionProps {
  message: string;
  onDismiss: () => void;
}

export default function HandoffTransition({
  message,
  onDismiss,
}: HandoffTransitionProps) {
  const slideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Slide in from right
    Animated.timing(slideAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();

    const timer = setTimeout(() => {
      onDismiss();
    }, 2000);

    return () => clearTimeout(timer);
  }, [slideAnim, onDismiss]);

  const translateX = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [400, 0],
  });

  return (
    <Pressable
      style={styles.overlay}
      onPress={onDismiss}
      testID="handoff-overlay"
    >
      <Animated.View
        style={[styles.card, { transform: [{ translateX }] }]}
        testID="handoff-card"
      >
        <Text style={styles.emoji}>🌙</Text>
        <Text style={styles.message} testID="handoff-message">
          {message}
        </Text>
        <Text style={styles.hint}>Tap to continue</Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: "center",
    backgroundColor: "#1E0A47",
    borderRadius: 24,
    gap: 12,
    maxWidth: 320,
    padding: 32,
    width: "85%",
  },
  emoji: { fontSize: 56 },
  hint: { color: "#6B7280", fontSize: 12, marginTop: 8 },
  message: {
    color: "#E0E7FF",
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
  },
  overlay: {
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.85)",
    bottom: 0,
    justifyContent: "center",
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
});
