/**
 * OfflineBanner — slim, non-blocking banner shown when the device is offline.
 * Slides in/out with a 150ms animation.
 */
import { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text } from "react-native";

interface OfflineBannerProps {
  visible: boolean;
}

export default function OfflineBanner({ visible }: OfflineBannerProps) {
  const slideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: visible ? 1 : 0,
      duration: 150,
      useNativeDriver: true,
    }).start();
  }, [visible, slideAnim]);

  const translateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-40, 0],
  });

  return (
    <Animated.View
      style={[styles.banner, { transform: [{ translateY }], opacity: slideAnim, pointerEvents: "none" }]}
      testID="offline-banner"
    >
      <Text style={styles.text}>📶 Offline — showing last known data</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: "#374151",
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  text: { color: "#D1D5DB", fontSize: 12, textAlign: "center" },
});
