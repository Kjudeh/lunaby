import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import RoxyAvatar from "@/components/avatar/RoxyAvatar";

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <View style={styles.roxyContainer}>
        <RoxyAvatar animation="wave" loop style={styles.roxy} />
      </View>

      <Text style={styles.logo}>Lunaby</Text>
      <Text style={styles.tagline}>
        Magical bedtime stories,{"\n"}crafted for your child.
      </Text>

      <Pressable
        style={styles.button}
        onPress={() => router.push("/(child)/onboarding/profile")}
        testID="welcome-cta-button"
      >
        <Text style={styles.buttonText}>Let&apos;s get started</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    backgroundColor: "#7C3AED",
    borderRadius: 16,
    paddingHorizontal: 40,
    paddingVertical: 16,
  },
  buttonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
  },
  container: {
    alignItems: "center",
    backgroundColor: "#0B0E1A",
    flex: 1,
    justifyContent: "center",
    padding: 32,
  },
  logo: {
    color: "#F9FAFB",
    fontSize: 48,
    fontWeight: "900",
    letterSpacing: -1,
    marginBottom: 8,
  },
  roxy: {
    height: 200,
    width: 200,
  },
  roxyContainer: {
    marginBottom: 16,
  },
  tagline: {
    color: "#9CA3AF",
    fontSize: 18,
    lineHeight: 28,
    marginBottom: 48,
    textAlign: "center",
  },
});
