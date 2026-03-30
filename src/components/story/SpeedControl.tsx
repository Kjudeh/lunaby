import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import type { SpeedLevel } from "@/types/audio";

interface Props {
  speed: SpeedLevel;
  onPress: () => void;
}

const ICON: Record<SpeedLevel, string> = {
  0.75: "🐢",
  1.0: "",
  1.25: "🐇",
};

const LABEL: Record<SpeedLevel, string> = {
  0.75: "0.75x",
  1.0: "1x",
  1.25: "1.25x",
};

export default function SpeedControl({ speed, onPress }: Props) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  function handlePress() {
    scale.value = withSpring(0.85, { damping: 5 }, () => {
      scale.value = withSpring(1);
    });
    onPress();
  }

  const icon = ICON[speed];
  const label = LABEL[speed];

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        style={styles.button}
        onPress={handlePress}
        testID="speed-control-button"
        accessibilityLabel={`Playback speed: ${label}. Tap to change.`}
        accessibilityHint="Double tap to change playback speed"
        accessibilityRole="button"
      >
        <View style={styles.row}>
          {icon ? <Text style={styles.icon}>{icon}</Text> : null}
          <Text testID="speed-control-label" style={styles.label}>
            {label}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  icon: { fontSize: 16, marginRight: 4 },
  label: { color: "#A78BFA", fontSize: 14, fontWeight: "600" },
  row: { alignItems: "center", flexDirection: "row" },
});
