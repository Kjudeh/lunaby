import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { SUPPORTED_LANGUAGES } from "@/constants/languages";

import { useOnboarding } from "./_layout";

export default function LanguageScreen() {
  const router = useRouter();
  const { onboarding, setOnboarding } = useOnboarding();
  const [selected, setSelected] = useState(onboarding.language ?? "en");

  function handleNext() {
    setOnboarding((prev) => ({ ...prev, language: selected }));
    router.push("/(child)/onboarding/bedtime");
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>What language?</Text>
      <Text style={styles.subtitle}>
        Stories will be told in this language.
      </Text>

      <View style={styles.grid}>
        {SUPPORTED_LANGUAGES.map((lang) => (
          <Pressable
            key={lang.code}
            style={[styles.card, selected === lang.code && styles.cardSelected]}
            onPress={() => setSelected(lang.code)}
            testID={`language-card-${lang.code}`}
            accessibilityRole="button"
            accessibilityLabel={lang.label}
          >
            <Text style={styles.flag}>{lang.flag}</Text>
            <Text style={styles.langLabel}>{lang.label}</Text>
          </Pressable>
        ))}
      </View>

      <Pressable
        style={styles.button}
        onPress={handleNext}
        testID="language-next-button"
      >
        <Text style={styles.buttonText}>Next</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    backgroundColor: "#7C3AED",
    borderRadius: 12,
    marginTop: 16,
    paddingVertical: 14,
  },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  card: {
    alignItems: "center",
    backgroundColor: "#1E2235",
    borderColor: "transparent",
    borderRadius: 16,
    borderWidth: 2,
    marginBottom: 12,
    padding: 16,
    width: "47%",
  },
  cardSelected: {
    borderColor: "#A78BFA",
  },
  container: {
    backgroundColor: "#0B0E1A",
    flexGrow: 1,
    padding: 24,
    paddingTop: 48,
  },
  flag: {
    fontSize: 36,
    marginBottom: 8,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  langLabel: {
    color: "#F9FAFB",
    fontSize: 14,
    fontWeight: "600",
  },
  subtitle: {
    color: "#9CA3AF",
    fontSize: 16,
    marginBottom: 24,
  },
  title: {
    color: "#F9FAFB",
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 8,
  },
});
