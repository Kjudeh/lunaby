import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";

import RoxyAvatar from "@/components/avatar/RoxyAvatar";

import { useOnboarding } from "./_layout";

export default function RevealScreen() {
  const router = useRouter();
  const { onboarding, setOnboarding } = useOnboarding();
  const params = useLocalSearchParams<{ bedtime?: string }>();

  // Persist bedtime from params into context on mount
  useEffect(() => {
    const bedtime = params.bedtime ?? "";
    setOnboarding((prev) => ({ ...prev, bedtime }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const greetingOpacity = useRef(new Animated.Value(0)).current;
  const buttonOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // t=400ms — greeting fades in (400ms duration → fully visible at t=800ms)
    // t=3300ms — Continue button fades in
    Animated.sequence([
      Animated.delay(400),
      Animated.timing(greetingOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.delay(2500),
      Animated.timing(buttonOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  }, [greetingOpacity, buttonOpacity]);

  const childName = onboarding.childName || "friend";
  const companionName = onboarding.companionName || "Roxy";

  return (
    <View style={styles.container}>
      <RoxyAvatar
        animation="wave"
        autoPlay
        loop={false}
        style={styles.roxy}
        testID="reveal-roxy"
      />

      <Animated.Text
        style={[styles.greeting, { opacity: greetingOpacity }]}
        testID="reveal-greeting"
      >
        Hi {childName}!{"\n"}I&apos;m {companionName}!
      </Animated.Text>

      <Animated.View style={{ opacity: buttonOpacity }}>
        <Pressable
          style={styles.button}
          onPress={() => router.push("/(child)/onboarding/first-story")}
          testID="reveal-continue-button"
        >
          <Text style={styles.buttonText}>Continue ✨</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    backgroundColor: "#7C3AED",
    borderRadius: 16,
    paddingHorizontal: 48,
    paddingVertical: 16,
  },
  buttonText: { color: "#fff", fontSize: 18, fontWeight: "700" },
  container: {
    alignItems: "center",
    backgroundColor: "#0B0E1A",
    flex: 1,
    justifyContent: "center",
    padding: 32,
  },
  greeting: {
    color: "#F9FAFB",
    fontSize: 32,
    fontWeight: "700",
    lineHeight: 44,
    marginBottom: 48,
    marginTop: 24,
    textAlign: "center",
  },
  roxy: { height: 220, width: 220 },
});
