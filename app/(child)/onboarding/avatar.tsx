import { useRouter } from "expo-router";
import LottieView from "lottie-react-native";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import AvatarPicker from "@/components/onboarding/AvatarPicker";
import type { AvatarAnimal } from "@/types/profile";

import { useOnboarding } from "./_layout";

export default function AvatarScreen() {
  const router = useRouter();
  const { onboarding, setOnboarding } = useOnboarding();

  function handleSelect(avatar: AvatarAnimal) {
    setOnboarding((prev) => ({ ...prev, avatarAnimal: avatar }));
    router.push("/(child)/onboarding/naming");
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Roxy guide character */}
      <View style={styles.roxyContainer}>
        <LottieView
          source={require("@/../assets/animations/roxy-wave.json")}
          autoPlay
          loop
          style={styles.roxy}
          testID="roxy-lottie"
        />
      </View>

      <Text style={styles.title}>Choose your companion</Text>
      <Text style={styles.subtitle}>
        Who will guide your little one to dreamland?
      </Text>

      <AvatarPicker
        selectedAvatar={onboarding.avatarAnimal}
        onSelect={handleSelect}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#0B0E1A",
    flexGrow: 1,
    padding: 24,
    paddingTop: 32,
  },
  roxy: {
    height: 160,
    width: 160,
  },
  roxyContainer: {
    alignItems: "center",
    marginBottom: 24,
  },
  subtitle: {
    color: "#9CA3AF",
    fontSize: 16,
    marginBottom: 24,
    textAlign: "center",
  },
  title: {
    color: "#F9FAFB",
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 8,
    textAlign: "center",
  },
});
