import React, { useEffect, useMemo } from "react";
import { Dimensions, StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");
const STAR_COUNT = 50;

interface Star {
  x: number;
  y: number;
  size: number;
  delay: number;
}

function generateStars(): Star[] {
  return Array.from({ length: STAR_COUNT }, () => ({
    x: Math.random() * SCREEN_W,
    y: Math.random() * SCREEN_H,
    size: 2 + Math.random() * 3, // 2–5px
    delay: Math.random() * 2000, // staggered up to 2s
  }));
}

function StarDot({ star }: { star: Star }) {
  const opacity = useSharedValue(Math.random() * 0.5 + 0.3);

  useEffect(() => {
    opacity.value = withDelay(
      star.delay,
      withRepeat(
        withTiming(Math.random() * 0.4 + 0.6, {
          duration: 1500 + Math.random() * 1000,
        }),
        -1,
        true,
      ),
    );
  }, [opacity, star.delay]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      style={[
        styles.star,
        {
          left: star.x,
          top: star.y,
          width: star.size,
          height: star.size,
          borderRadius: star.size / 2,
        },
        animatedStyle,
      ]}
    />
  );
}

interface Props {
  /** Seconds after mount to begin the fade-to-black (default 20) */
  fadeStartSeconds?: number;
  /** Duration of fade-to-black in seconds (default 10) */
  fadeDurationSeconds?: number;
}

export default function StarfieldOverlay({
  fadeStartSeconds = 20,
  fadeDurationSeconds = 10,
}: Props) {
  const stars = useMemo(() => generateStars(), []);
  const blackOverlayOpacity = useSharedValue(0);

  useEffect(() => {
    blackOverlayOpacity.value = withDelay(
      fadeStartSeconds * 1000,
      withTiming(1, { duration: fadeDurationSeconds * 1000 }),
    );
  }, [blackOverlayOpacity, fadeStartSeconds, fadeDurationSeconds]);

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: blackOverlayOpacity.value,
  }));

  return (
    <View
      style={[styles.container, { pointerEvents: "none" }]}
      testID="starfield-overlay"
    >
      {stars.map((star, i) => (
        <StarDot key={i} star={star} />
      ))}
      <Animated.View style={[styles.blackOverlay, overlayStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  blackOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#000",
  },
  container: {
    ...StyleSheet.absoluteFillObject,
  },
  star: {
    backgroundColor: "#fff",
    position: "absolute",
  },
});
