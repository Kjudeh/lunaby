import LottieView from "lottie-react-native";
import { forwardRef, useEffect, useRef } from "react";
import { Animated, Platform, StyleSheet, View } from "react-native";
import type { ViewStyle } from "react-native";

export type RoxyAnimation = "wave" | "sleep" | "confetti" | "stars";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const ANIMATION_MAP: Record<RoxyAnimation, ReturnType<typeof require>> = {
  wave: require("@/../assets/animations/roxy-wave.json"),
  sleep: require("@/../assets/animations/roxy-sleep.json"),
  confetti: require("@/../assets/animations/confetti.json"),
  stars: require("@/../assets/animations/stars-drift.json"),
};

export interface RoxyAvatarProps {
  animation: RoxyAnimation;
  autoPlay?: boolean;
  loop?: boolean;
  style?: ViewStyle;
  testID?: string;
}

// ── Web fallback: animated star field ─────────────────────────────────────────

const STAR_POSITIONS = [
  { x: "8%",  y: "12%", size: 6,  delay: 0 },
  { x: "25%", y: "8%",  size: 4,  delay: 400 },
  { x: "55%", y: "15%", size: 8,  delay: 800 },
  { x: "78%", y: "6%",  size: 5,  delay: 200 },
  { x: "90%", y: "20%", size: 7,  delay: 1200 },
  { x: "15%", y: "35%", size: 5,  delay: 600 },
  { x: "40%", y: "28%", size: 4,  delay: 1000 },
  { x: "68%", y: "40%", size: 9,  delay: 300 },
  { x: "85%", y: "55%", size: 5,  delay: 700 },
  { x: "5%",  y: "60%", size: 6,  delay: 1400 },
  { x: "30%", y: "70%", size: 4,  delay: 900 },
  { x: "50%", y: "80%", size: 7,  delay: 100 },
  { x: "72%", y: "75%", size: 5,  delay: 500 },
  { x: "92%", y: "82%", size: 4,  delay: 1100 },
  { x: "20%", y: "90%", size: 8,  delay: 1600 },
];

function CONFETTI_POSITIONS() {
  return [
    { x: "10%", y: "5%",  color: "#F87171", delay: 0 },
    { x: "30%", y: "10%", color: "#FBBF24", delay: 200 },
    { x: "55%", y: "3%",  color: "#34D399", delay: 400 },
    { x: "75%", y: "8%",  color: "#60A5FA", delay: 600 },
    { x: "90%", y: "15%", color: "#A78BFA", delay: 800 },
    { x: "15%", y: "30%", color: "#F472B6", delay: 100 },
    { x: "45%", y: "25%", color: "#FBBF24", delay: 300 },
    { x: "65%", y: "35%", color: "#34D399", delay: 500 },
    { x: "80%", y: "50%", color: "#F87171", delay: 700 },
    { x: "25%", y: "55%", color: "#60A5FA", delay: 900 },
  ];
}

function StarDot({ x, y, size, delay }: { x: string; y: string; size: number; delay: number }) {
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(opacity, { toValue: 1, duration: 800, useNativeDriver: false }),
        Animated.timing(opacity, { toValue: 0.2, duration: 1200, useNativeDriver: false }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [opacity, delay]);

  return (
    <Animated.View
      // @ts-expect-error web-only percentage strings
      style={[webStyles.star, { left: x, top: y, width: size, height: size, borderRadius: size / 2, opacity }]}
    />
  );
}

function ConfettiDot({ x, y, color, delay }: { x: string; y: string; color: string; delay: number }) {
  const translateY = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(translateY, { toValue: 60, duration: 1500, useNativeDriver: false }),
          Animated.timing(opacity, { toValue: 0, duration: 1500, useNativeDriver: false }),
        ]),
        Animated.parallel([
          Animated.timing(translateY, { toValue: 0, duration: 0, useNativeDriver: false }),
          Animated.timing(opacity, { toValue: 1, duration: 0, useNativeDriver: false }),
        ]),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [translateY, opacity, delay]);

  return (
    <Animated.View
      // @ts-expect-error web-only percentage strings
      style={[webStyles.confettiDot, { left: x, top: y, backgroundColor: color, opacity, transform: [{ translateY }] }]}
    />
  );
}

function PulseGlow({ style }: { style?: ViewStyle }) {
  const pulseOpacity = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseOpacity, { toValue: 1, duration: 1000, useNativeDriver: false }),
        Animated.timing(pulseOpacity, { toValue: 0.6, duration: 1000, useNativeDriver: false }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [pulseOpacity]);

  return (
    <View style={[webStyles.container, style, { pointerEvents: "none" }]}>
      <Animated.View style={[webStyles.glow, { opacity: pulseOpacity }]} />
    </View>
  );
}

function WebFallback({ animation, style }: { animation: RoxyAnimation; style?: ViewStyle; testID?: string }) {
  if (animation === "stars") {
    return (
      <View style={[webStyles.container, style, { pointerEvents: "none" }]}>
        {STAR_POSITIONS.map((s, i) => (
          <StarDot key={i} {...s} />
        ))}
      </View>
    );
  }

  if (animation === "confetti") {
    return (
      <View style={[webStyles.container, style, { pointerEvents: "none" }]}>
        {CONFETTI_POSITIONS().map((c, i) => (
          <ConfettiDot key={i} {...c} />
        ))}
      </View>
    );
  }

  // wave / sleep — pulsing glow
  return <PulseGlow style={style} />;
}

const webStyles = StyleSheet.create({
  confettiDot: { borderRadius: 4, height: 8, position: "absolute", width: 8 },
  container: { overflow: "hidden", position: "absolute" },
  glow: {
    backgroundColor: "#7C3AED",
    borderRadius: 200,
    bottom: "20%",
    left: "20%",
    opacity: 0.15,
    position: "absolute",
    right: "20%",
    top: "20%",
  },
  star: { backgroundColor: "#FFF9C4", position: "absolute" },
});

// ── Main component ─────────────────────────────────────────────────────────────

const RoxyAvatar = forwardRef<LottieView, RoxyAvatarProps>(function RoxyAvatar(
  { animation, autoPlay = true, loop = true, style, testID },
  ref,
) {
  if (Platform.OS === "web") {
    return (
      <WebFallback
        animation={animation}
        style={style}
        testID={testID ?? `roxy-avatar-${animation}`}
      />
    );
  }

  return (
    <LottieView
      ref={ref}
      source={ANIMATION_MAP[animation]}
      autoPlay={autoPlay}
      loop={loop}
      style={style}
      testID={testID ?? `roxy-avatar-${animation}`}
    />
  );
});

export default RoxyAvatar;
