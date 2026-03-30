import React, { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import * as SleepTimer from "@/services/audio/SleepTimer";
import { useAudioStore } from "@/stores/audioStore";
import type { SleepTimerOption } from "@/types/audio";

const OPTIONS: { label: string; value: SleepTimerOption }[] = [
  { label: "5 min", value: 5 },
  { label: "10 min", value: 10 },
  { label: "15 min", value: 15 },
  { label: "30 min", value: 30 },
  { label: "End of story", value: "end-of-story" },
];

function formatRemaining(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  return `${Math.ceil(seconds / 60)}m`;
}

export default function SleepTimerButton() {
  const [modalVisible, setModalVisible] = useState(false);
  const timerOption = useAudioStore((s) => s.state.sleepTimerOption);
  const remainingSeconds = useAudioStore(
    (s) => s.state.sleepTimerRemainingSeconds,
  );
  const isTimerActive = timerOption !== null;

  // Gentle pulse animation when active
  const opacity = useSharedValue(1);
  useEffect(() => {
    if (isTimerActive) {
      opacity.value = withRepeat(withTiming(0.5, { duration: 1000 }), -1, true);
    } else {
      opacity.value = 1;
    }
  }, [isTimerActive, opacity]);
  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  function handlePress() {
    setModalVisible(true);
  }

  function handleSelectOption(option: SleepTimerOption) {
    SleepTimer.start(
      option,
      () => useAudioStore.getState().state.durationSeconds,
      () => useAudioStore.getState().state.positionSeconds,
    );
    setModalVisible(false);
  }

  function handleCancel() {
    SleepTimer.cancel();
    setModalVisible(false);
  }

  return (
    <>
      <Pressable
        style={styles.button}
        onPress={handlePress}
        testID="sleep-timer-button"
      >
        <Animated.View style={animatedStyle}>
          <Text style={[styles.icon, isTimerActive && styles.iconActive]}>
            🌙
          </Text>
        </Animated.View>
        {isTimerActive && remainingSeconds !== null && (
          <View style={styles.badge} testID="sleep-timer-remaining">
            <Text style={styles.badgeText}>
              {formatRemaining(remainingSeconds)}
            </Text>
          </View>
        )}
      </Pressable>

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <Pressable
          style={styles.overlay}
          onPress={() => setModalVisible(false)}
        >
          <View style={styles.sheet}>
            {isTimerActive ? (
              /* Cancel confirmation */
              <View testID="sleep-timer-cancel-confirm">
                <Text style={styles.sheetTitle}>Cancel sleep timer?</Text>
                <Pressable
                  style={styles.confirmRow}
                  onPress={handleCancel}
                  testID="sleep-timer-confirm-cancel"
                >
                  <Text style={styles.confirmText}>Yes, cancel</Text>
                </Pressable>
                <Pressable
                  style={styles.dismissRow}
                  onPress={() => setModalVisible(false)}
                  testID="sleep-timer-keep"
                >
                  <Text style={styles.dismissText}>Keep timer</Text>
                </Pressable>
              </View>
            ) : (
              /* Option picker */
              <View testID="sleep-timer-options">
                <Text style={styles.sheetTitle}>Sleep timer</Text>
                {OPTIONS.map((opt) => (
                  <Pressable
                    key={String(opt.value)}
                    style={styles.optionRow}
                    onPress={() => handleSelectOption(opt.value)}
                    testID={`sleep-timer-option-${opt.value}`}
                  >
                    <Text style={styles.optionText}>{opt.label}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  badge: {
    backgroundColor: "#A78BFA",
    borderRadius: 8,
    paddingHorizontal: 4,
    paddingVertical: 2,
    position: "absolute",
    right: -4,
    top: -4,
  },
  badgeText: { color: "#fff", fontSize: 10, fontWeight: "700" },
  button: { padding: 8 },
  confirmRow: {
    paddingVertical: 14,
  },
  confirmText: { color: "#EF4444", fontSize: 16, textAlign: "center" },
  dismissRow: { paddingVertical: 14 },
  dismissText: { color: "#6B7280", fontSize: 16, textAlign: "center" },
  icon: { color: "#9CA3AF", fontSize: 22 },
  iconActive: { color: "#A78BFA" },
  optionRow: {
    borderTopColor: "#1F2937",
    borderTopWidth: 1,
    paddingVertical: 14,
  },
  optionText: { color: "#F9FAFB", fontSize: 16, textAlign: "center" },
  overlay: {
    backgroundColor: "rgba(0,0,0,0.5)",
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#111827",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 40,
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  sheetTitle: {
    color: "#F9FAFB",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 12,
    textAlign: "center",
  },
});
